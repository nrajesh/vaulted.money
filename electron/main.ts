import {
  app,
  BrowserWindow,
  ipcMain,
  dialog,
  Menu,
  nativeImage,
  nativeTheme,
  shell,
  systemPreferences,
  Tray,
  type IpcMainEvent,
  type IpcMainInvokeEvent,
} from "electron";
import { pathToFileURL } from "url";
import { externalUrlToOpen, isAppUrl } from "./navigationGuard";
import { buildAppMenuTemplate } from "./appMenu";
import { QuickHideState, readStoredHidden } from "./quickHide";
import { buildTrayMenuTemplate, trayIconPath, usesTray } from "./tray";
import { APP_DISPLAY_NAME, chooseDataFolder } from "./appName";
import * as path from "path";
import * as fs from "fs";
import * as Security from "./security";
import { ApiServer, type RelayRequest, type RelayResponse } from "./apiServer";
import { DEFAULT_API_PORT, generateToken, isValidPort } from "./apiAuth";
import {
  detectClaude,
  realClaudeCodeDeps,
  setupClaudeCodePlugin,
} from "./claudeCode";
import {
  codexServerTarget,
  copyServerFile,
  detectCodex,
  setupCodex,
} from "./codex";

let mainWindow: BrowserWindow | null = null;
// Kept in a module variable so the tray icon is not garbage-collected.
let tray: Tray | null = null;
let isQuitting = false;

// Name the app and its data folder before anything reads them (the
// single-instance lock below already does). See appName.ts. A data folder
// given with --user-data-dir wins: the marketing videos start the app with a
// throwaway one, so a take never touches the real data folder.
app.setName(APP_DISPLAY_NAME);
if (!app.commandLine.hasSwitch("user-data-dir")) {
  app.setPath(
    "userData",
    chooseDataFolder({
      appData: app.getPath("appData"),
      windowsStore: process.windowsStore === true,
      exists: (folder) => fs.existsSync(folder),
      rename: (from, to) => fs.renameSync(from, to),
    }),
  );
}

// One copy of the app at a time: two windows writing the same IndexedDB
// would trip over each other. Opening the app again (from the Start menu,
// say, while it sits in the tray) brings back the window that is running.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => showMainWindow());
}

function showMainWindow() {
  if (!mainWindow) {
    createWindow();
    return;
  }
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

/** Windows and Linux: the tray icon reopens the hidden window (see tray.ts). */
function createTray() {
  const image = nativeImage.createFromPath(
    trayIconPath({
      platform: process.platform,
      isPackaged: app.isPackaged,
      resourcesPath: process.resourcesPath,
      appPath: app.getAppPath(),
    }),
  );
  tray = new Tray(image);
  tray.setToolTip(APP_DISPLAY_NAME);
  tray.setContextMenu(
    Menu.buildFromTemplate(
      buildTrayMenuTemplate({
        appName: APP_DISPLAY_NAME,
        open: showMainWindow,
        quickHide: () => quickHideState?.hide(),
        quit: () => app.quit(),
      }),
    ),
  );
  // Windows opens the window on a click; Linux desktops show the menu.
  tray.on("click", showMainWindow);
}
let authorizedBackupFolders = new Set<string>();

// --- Local REST API -------------------------------------------------------
// Opt-in and loopback-only. The server lives here; the data lives in the
// renderer, so requests are relayed to it over IPC (see src/api/ApiBridge).
interface ApiConfig {
  enabled: boolean;
  port: number;
  token: string;
}

const API_RELAY_TIMEOUT_MS = 2 * 60 * 1000;
const pendingApiRequests = new Map<
  string,
  { resolve: (r: RelayResponse) => void; timer: NodeJS.Timeout }
>();
let apiRequestCounter = 0;
let apiConfig: ApiConfig = {
  enabled: false,
  port: DEFAULT_API_PORT,
  token: "",
};

const apiConfigPath = () =>
  path.join(app.getPath("userData"), "api-config.json");

function loadApiConfig(): ApiConfig {
  let stored: Partial<ApiConfig> = {};
  try {
    stored = JSON.parse(fs.readFileSync(apiConfigPath(), "utf-8"));
  } catch {
    // First run or unreadable file: fall through to defaults.
  }
  return {
    enabled: stored.enabled === true,
    port: isValidPort(stored.port) ? stored.port : DEFAULT_API_PORT,
    token:
      typeof stored.token === "string" && stored.token.length >= 32
        ? stored.token
        : generateToken(),
  };
}

function saveApiConfig() {
  // The token is a credential: keep the file private to the current user.
  fs.writeFileSync(apiConfigPath(), JSON.stringify(apiConfig, null, 2), {
    encoding: "utf-8",
    mode: 0o600,
  });
}

function relayToRenderer(request: RelayRequest): Promise<RelayResponse> {
  return new Promise((resolve) => {
    const target = mainWindow?.webContents;
    if (!target || target.isLoading()) {
      resolve({
        status: 503,
        body: {
          error: {
            code: "ui_not_ready",
            message: "The app is still starting; retry shortly",
          },
        },
      });
      return;
    }
    const id = String(++apiRequestCounter);
    const timer = setTimeout(() => {
      pendingApiRequests.delete(id);
      resolve({
        status: 504,
        body: {
          error: {
            code: "timeout",
            message: "The app did not respond in time",
          },
        },
      });
    }, API_RELAY_TIMEOUT_MS);
    pendingApiRequests.set(id, { resolve, timer });
    target.send("api:request", id, request);
  });
}

// Quick hide (see quickHide.ts). Until it is loaded the API counts as locked,
// though the server is only started after it is.
let quickHideState: QuickHideState | null = null;

const apiServer = new ApiServer(
  relayToRenderer,
  () => quickHideState?.isHidden() ?? true,
);

function apiStatus() {
  return {
    enabled: apiConfig.enabled,
    port: apiConfig.port,
    token: apiConfig.token,
    running: apiServer.running,
    url: `http://127.0.0.1:${apiConfig.port}/api/v1`,
  };
}

async function applyApiConfig(): Promise<string | null> {
  try {
    if (apiConfig.enabled) {
      await apiServer.start(apiConfig.port, apiConfig.token);
    } else {
      await apiServer.stop();
    }
    return null;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[api] Failed to apply configuration:", message);
    return message;
  }
}

/** The page the app window is meant to show (see navigationGuard.ts). */
function appEntryUrl() {
  return (
    process.env.VITE_DEV_SERVER_URL ??
    pathToFileURL(path.join(__dirname, "../dist/index.html")).href
  );
}

function openOutside(url: string) {
  const safeUrl = externalUrlToOpen(url);
  if (safeUrl) void shell.openExternal(safeUrl);
}

/**
 * Only the app's own page in the app window may use the privileged IPC
 * channels. Navigation is already locked down; this is the second wall.
 */
function isTrustedSender(event: IpcMainEvent | IpcMainInvokeEvent) {
  return (
    event.sender === mainWindow?.webContents &&
    isAppUrl(event.senderFrame?.url ?? "", appEntryUrl())
  );
}

function handleTrusted(
  channel: string,
  // `never[]` accepts handlers with any typed parameters, like ipcMain.handle.
  listener: (event: IpcMainInvokeEvent, ...args: never[]) => unknown,
) {
  ipcMain.handle(channel, (event, ...args) => {
    if (!isTrustedSender(event)) {
      throw new Error(`Refused "${channel}" from a page that is not the app`);
    }
    return listener(event, ...(args as never[]));
  });
}

/**
 * Keep the app window on the app. Its preload exposes the Local API token
 * and file access to whatever page it shows, so links, dropped URLs and
 * redirects to anything else are stopped, and new windows are never made:
 * web links open in the user's browser instead.
 */
function lockWindowToApp(window: BrowserWindow) {
  const contents = window.webContents;
  contents.setWindowOpenHandler(({ url }) => {
    openOutside(url);
    return { action: "deny" };
  });
  contents.on("will-navigate", (event, url) => {
    if (isAppUrl(url, appEntryUrl())) return;
    event.preventDefault();
    openOutside(url);
  });
  contents.on("will-redirect", (event, url) => {
    if (!isAppUrl(url, appEntryUrl())) event.preventDefault();
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    // The layout works down to phone widths; below this it stops making sense.
    minWidth: 420,
    minHeight: 560,
    // The window is named after the app, not the web page's longer title.
    title: APP_DISPLAY_NAME,
    // Keep the window hidden until the first paint, and give it the app's
    // background colour, so it never flashes white before the theme loads.
    // The app's default theme is dark, matching the <meta name="theme-color">.
    show: false,
    backgroundColor: nativeTheme.shouldUseDarkColors ? "#0d1520" : "#ffffff",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      nodeIntegration: false,
      contextIsolation: true,
      backgroundThrottling: false,
    },
  });
  lockWindowToApp(mainWindow);
  // Keep that name: by default Electron copies the page's <title> (the
  // website's "Vaulted Money — private, local-first …") into the title bar.
  mainWindow.on("page-title-updated", (event) => event.preventDefault());

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(
      `${process.env.VITE_DEV_SERVER_URL.replace(/\/$/, "")}/#/ledgers`,
    );
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, "../dist/index.html"), {
      hash: "/ledgers",
    });
  }

  mainWindow.once("ready-to-show", () => mainWindow?.show());

  mainWindow.on("close", (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow?.hide();
      return false;
    }
  });
}

app.on("before-quit", () => {
  isQuitting = true;
  void apiServer.stop();
});

app.whenReady().then(() => {
  // Replace Electron's default menu (which has web items such as "Reload"
  // and "Toggle Developer Tools") with a standard Mac menu.
  Menu.setApplicationMenu(
    Menu.buildFromTemplate(
      buildAppMenuTemplate({
        appName: APP_DISPLAY_NAME,
        isMac: process.platform === "darwin",
        isDev: Boolean(process.env.VITE_DEV_SERVER_URL),
        openWebsite: () => void shell.openExternal("https://vaulted.money"),
        quickHide: () => quickHideState?.hide(),
      }),
    ),
  );
  createWindow();
  if (usesTray(process.platform)) createTray();

  // Initialize authorized folders from config
  const backupConfigPath = path.join(
    app.getPath("userData"),
    "backup-config.json",
  );
  authorizedBackupFolders = Security.loadAuthorizedFolders(backupConfigPath);

  // --- Quick hide ---
  // Loaded before the API server starts, so a restart never opens a gap.
  const quickHidePath = path.join(app.getPath("userData"), "quick-hide.json");
  quickHideState = new QuickHideState({
    readHidden: () =>
      readStoredHidden(() => fs.readFileSync(quickHidePath, "utf-8")),
    writeHidden: (hidden) =>
      fs.writeFileSync(quickHidePath, JSON.stringify({ hidden }), {
        encoding: "utf-8",
        mode: 0o600,
      }),
    touchId:
      process.platform === "darwin"
        ? {
            available: () => systemPreferences.canPromptTouchID(),
            prompt: (reason) => systemPreferences.promptTouchID(reason),
          }
        : null,
  });
  quickHideState.onChange((hidden) =>
    mainWindow?.webContents.send("quickhide:changed", hidden),
  );

  handleTrusted("quickhide:read", () => ({
    hidden: quickHideState?.isHidden() ?? true,
    method: quickHideState?.method() ?? "click",
  }));
  handleTrusted("quickhide:method", () => quickHideState?.method() ?? "click");
  // The renderer can ask to hide. Only these two calls can show the app again.
  handleTrusted("quickhide:hide", () => quickHideState?.hide());
  handleTrusted("quickhide:unlock", (_event, reason: string) =>
    quickHideState?.unlock(
      typeof reason === "string" && reason.length > 0 && reason.length < 200
        ? reason
        : "Show Vaulted Money",
    ),
  );

  // --- Local REST API wiring ---
  apiConfig = loadApiConfig();
  saveApiConfig();
  void applyApiConfig();

  ipcMain.on("api:response", (event, id: string, response: RelayResponse) => {
    // Only our own window may answer relayed requests.
    if (!isTrustedSender(event)) return;
    const pending = pendingApiRequests.get(id);
    if (!pending) return;
    clearTimeout(pending.timer);
    pendingApiRequests.delete(id);
    pending.resolve(response);
  });

  handleTrusted("api:get-config", () => apiStatus());

  handleTrusted(
    "api:set-config",
    async (_event, update: { enabled?: boolean; port?: number }) => {
      const previous = { ...apiConfig };
      if (typeof update?.enabled === "boolean")
        apiConfig.enabled = update.enabled;
      if (update?.port !== undefined) {
        if (!isValidPort(update.port)) {
          return {
            ...apiStatus(),
            error: "Port must be between 1024 and 65535",
          };
        }
        apiConfig.port = update.port;
      }
      const error = await applyApiConfig();
      if (error) {
        // Roll back so the stored config matches what is actually running.
        apiConfig = previous;
        await applyApiConfig();
      }
      saveApiConfig();
      return { ...apiStatus(), ...(error && { error }) };
    },
  );

  handleTrusted("api:regenerate-token", () => {
    apiConfig.token = generateToken();
    apiServer.setToken(apiConfig.token);
    saveApiConfig();
    return apiStatus();
  });

  // Where the bundled MCP server lives, for the "Connect to agent" panel.
  // Takes no arguments: the path is computed here, never supplied by the renderer.
  handleTrusted("api:get-connect-info", () => ({
    serverPath: app.isPackaged
      ? path.join(process.resourcesPath, "mcp", "server.mjs")
      : path.join(app.getAppPath(), "mcp", "server.mjs"),
  }));

  // Looks for Claude on this computer and sets up the Claude Code plugin.
  // Neither takes arguments, and only a short result code goes back.
  handleTrusted("claude:detect", () => detectClaude(realClaudeCodeDeps()));
  handleTrusted("claude:setup-code-plugin", () =>
    setupClaudeCodePlugin(realClaudeCodeDeps()),
  );

  // Same for Codex. The server is copied to a stable place in the app's data
  // folder so an app update or move never leaves Codex pointing at a missing file.
  handleTrusted("codex:detect", () => detectCodex(realClaudeCodeDeps()));
  handleTrusted("codex:setup", () =>
    setupCodex(
      realClaudeCodeDeps(),
      {
        source: app.isPackaged
          ? path.join(process.resourcesPath, "mcp", "server.mjs")
          : path.join(app.getAppPath(), "mcp", "server.mjs"),
        target: codexServerTarget({
          windowsStore: process.windowsStore === true,
          home: app.getPath("home"),
          userData: app.getPath("userData"),
        }),
      },
      copyServerFile,
    ),
  );

  handleTrusted("path-join", (_event, ...segments: unknown[]) => {
    if (!segments.every((segment) => typeof segment === "string")) {
      throw new Error("path-join expects string segments");
    }
    return path.join(...(segments as string[]));
  });

  handleTrusted("select-folder", async () => {
    const result = await dialog.showOpenDialog(mainWindow!, {
      properties: ["openDirectory", "createDirectory"],
    });
    if (result.canceled) return null;

    const selectedPath = result.filePaths[0];
    // SECURITY: Authorize the selected folder
    authorizedBackupFolders.add(selectedPath);
    Security.saveAuthorizedFolders(backupConfigPath, authorizedBackupFolders);

    return selectedPath;
  });

  handleTrusted(
    "write-backup-file",
    async (_event, folder: string, filename: string, content: string) => {
      try {
        // SECURITY: Prevent path traversal
        if (
          path.basename(filename) !== filename ||
          filename === ".." ||
          filename === "."
        ) {
          console.error(
            "Security alert: Attempted path traversal in filename",
            filename,
          );
          throw new Error("Invalid filename: Path traversal detected");
        }

        // SECURITY: Enforce file extension to prevent arbitrary file write
        if (
          !filename.endsWith(".json") &&
          !filename.endsWith(".lock") &&
          !filename.endsWith(".csv")
        ) {
          console.error("Security alert: Invalid file extension", filename);
          throw new Error(
            "Invalid filename: Only .json, .csv, and .lock files are allowed",
          );
        }

        // SECURITY: Validate folder authorization
        // Prevent arbitrary file writes to unauthorized locations
        if (!Security.isFolderAuthorized(folder, authorizedBackupFolders)) {
          console.error(
            "Security alert: Unauthorized backup folder attempt",
            folder,
          );
          throw new Error(
            "Unauthorized backup folder. Please re-select the folder in settings.",
          );
        }

        // Ensure directory exists
        if (!fs.existsSync(folder)) {
          fs.mkdirSync(folder, { recursive: true });
        }
        const filePath = path.join(folder, filename);
        await fs.promises.writeFile(filePath, content, "utf-8");
        return { success: true };
      } catch (error: unknown) {
        console.error("Backup write failed:", error);
        const errorMessage =
          error instanceof Error ? error.message : String(error);
        return { success: false, error: errorMessage };
      }
    },
  );

  handleTrusted("select-directory", async () => {
    const result = await dialog.showOpenDialog(mainWindow!, {
      properties: ["openDirectory", "createDirectory"],
    });
    if (result.canceled) return null;

    const selectedPath = result.filePaths[0];
    authorizedBackupFolders.add(selectedPath);
    Security.saveAuthorizedFolders(backupConfigPath, authorizedBackupFolders);
    return selectedPath;
  });

  handleTrusted("check-directory-access", async (_event, dirPath: string) => {
    try {
      await fs.promises.access(dirPath, fs.constants.R_OK | fs.constants.W_OK);
      return true;
    } catch {
      return false;
    }
  });

  handleTrusted("read-file", async (_event, filePath: string) => {
    const dir = path.dirname(filePath);
    if (!Security.isSyncDirAuthorized(dir, authorizedBackupFolders)) {
      throw new Error("Unauthorized file path");
    }
    return await fs.promises.readFile(filePath, "utf-8");
  });

  handleTrusted("delete-bill-file", async (_event, filePath: unknown) => {
    if (!Security.isDeletableBillFile(filePath, authorizedBackupFolders)) {
      throw new Error("Only an attached bill's file can be deleted");
    }
    // `force`: a file that is already gone is not an error.
    await fs.promises.rm(filePath, { force: true });
  });

  handleTrusted(
    "write-file",
    async (_event, filePath: string, content: string) => {
      const filename = path.basename(filePath);
      if (
        !filename.endsWith(".json") &&
        !filename.endsWith(".csv") &&
        !filename.endsWith(".lock")
      ) {
        throw new Error(
          "Invalid file extension: only .json, .csv, and .lock are allowed",
        );
      }
      const dir = path.dirname(filePath);
      if (!Security.isSyncDirAuthorized(dir, authorizedBackupFolders)) {
        throw new Error("Unauthorized file path");
      }
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      await fs.promises.writeFile(filePath, content, "utf-8");
    },
  );

  app.on("activate", () => {
    showMainWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
