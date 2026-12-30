export const isElectron = (): boolean => {
  return (
    typeof window !== "undefined" &&
    !!(window as unknown as { electron?: ElectronAPI }).electron
  );
};

export interface ElectronAPI {
  selectFolder: () => Promise<string | null>;
  saveBackup: (
    folder: string,
    filename: string,
    content: string,
  ) => Promise<{ success: boolean; error?: string }>;
  selectDirectory: () => Promise<string | null>;
  checkDirectoryAccess: (path: string) => Promise<boolean>;
  readFile: (path: string) => Promise<string>;
  writeFile: (path: string, content: string) => Promise<void>;
  /** Optional: absent in desktop builds older than 2.8.0. */
  deleteBillFile?: (path: string) => Promise<void>;
  joinPath: (...paths: string[]) => Promise<string>;
  // Local REST API (desktop only)
  onApiRequest: (handler: (id: string, request: unknown) => void) => () => void;
  sendApiResponse: (id: string, response: unknown) => void;
  getApiConfig: () => Promise<ApiServerStatus>;
  setApiConfig: (update: {
    enabled?: boolean;
    port?: number;
  }) => Promise<ApiServerStatus>;
  regenerateApiToken: () => Promise<ApiServerStatus>;
  getConnectInfo: () => Promise<{ serverPath: string }>;
  /** Optional: absent in desktop builds older than the setup button. */
  detectClaude?: () => Promise<{ code: boolean; desktop: boolean }>;
  setupClaudeCodePlugin?: () => Promise<"ready" | "failed" | "not-found">;
  detectCodex?: () => Promise<{ cli: boolean }>;
  setupCodex?: () => Promise<"ready" | "failed" | "not-found" | "node-missing">;
  /** Optional: absent in desktop builds older than quick hide. */
  quickHide?: ElectronQuickHide;
}

/** Quick hide, desktop side (see electron/quickHide.ts). */
export interface ElectronQuickHide {
  read: () => Promise<{ hidden: boolean; method: "biometric" | "click" }>;
  method: () => Promise<"biometric" | "click">;
  hide: () => Promise<void>;
  unlock: (reason: string) => Promise<"ok" | "cancelled" | "failed">;
  onChange: (handler: (hidden: boolean) => void) => () => void;
}

export interface ApiServerStatus {
  enabled: boolean;
  port: number;
  token: string;
  running: boolean;
  url: string;
  error?: string;
}

export const getElectronAPI = (): ElectronAPI | null => {
  if (isElectron()) {
    return (window as unknown as { electron?: ElectronAPI }).electron || null;
  }
  return null;
};
