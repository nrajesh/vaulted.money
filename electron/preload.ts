import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("electron", {
  selectFolder: () => ipcRenderer.invoke("select-folder"),
  saveBackup: (folder: string, filename: string, content: string) =>
    ipcRenderer.invoke("write-backup-file", folder, filename, content),
  selectDirectory: () => ipcRenderer.invoke("select-directory"),
  checkDirectoryAccess: (dirPath: string) =>
    ipcRenderer.invoke("check-directory-access", dirPath),
  readFile: (filePath: string) => ipcRenderer.invoke("read-file", filePath),
  writeFile: (filePath: string, content: string) =>
    ipcRenderer.invoke("write-file", filePath, content),
  deleteBillFile: (filePath: string) =>
    ipcRenderer.invoke("delete-bill-file", filePath),
  // A sandboxed preload cannot load Node's path module; main joins the paths.
  joinPath: (...paths: string[]) => ipcRenderer.invoke("path-join", ...paths),
  // Local REST API: the renderer executes requests the main process relays.
  onApiRequest: (
    handler: (id: string, request: unknown) => void,
  ): (() => void) => {
    const listener = (
      _event: Electron.IpcRendererEvent,
      id: string,
      request: unknown,
    ) => handler(id, request);
    ipcRenderer.on("api:request", listener);
    return () => ipcRenderer.removeListener("api:request", listener);
  },
  sendApiResponse: (id: string, response: unknown) =>
    ipcRenderer.send("api:response", id, response),
  getApiConfig: () => ipcRenderer.invoke("api:get-config"),
  setApiConfig: (update: { enabled?: boolean; port?: number }) =>
    ipcRenderer.invoke("api:set-config", update),
  regenerateApiToken: () => ipcRenderer.invoke("api:regenerate-token"),
  getConnectInfo: () => ipcRenderer.invoke("api:get-connect-info"),
  detectClaude: () => ipcRenderer.invoke("claude:detect"),
  setupClaudeCodePlugin: () => ipcRenderer.invoke("claude:setup-code-plugin"),
  detectCodex: () => ipcRenderer.invoke("codex:detect"),
  setupCodex: () => ipcRenderer.invoke("codex:setup"),
  // Quick hide. The hidden state lives in the main process (the Local API
  // answers 423 while it is on); the page can ask to hide, and can show the
  // app again only through unlock.
  quickHide: {
    read: () => ipcRenderer.invoke("quickhide:read"),
    method: () => ipcRenderer.invoke("quickhide:method"),
    hide: () => ipcRenderer.invoke("quickhide:hide"),
    unlock: (reason: string) => ipcRenderer.invoke("quickhide:unlock", reason),
    onChange: (handler: (hidden: boolean) => void): (() => void) => {
      const listener = (_event: Electron.IpcRendererEvent, hidden: boolean) =>
        handler(hidden);
      ipcRenderer.on("quickhide:changed", listener);
      return () => ipcRenderer.removeListener("quickhide:changed", listener);
    },
  },
});
