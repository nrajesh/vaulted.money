/**
 * The name people see in the tray, the menus and the window title.
 *
 * Electron's `app.name` comes from the "name" in package.json, which is
 * still the template's `vite_react_shadcn_ts`. It cannot simply be renamed:
 * Electron also names the data folder after it (%APPDATA% on Windows,
 * ~/Library/Application Support on a Mac), so a new name would open an empty
 * app and leave everyone's settings behind. Show this name instead.
 */
export const APP_DISPLAY_NAME = "Vaulted Money";
