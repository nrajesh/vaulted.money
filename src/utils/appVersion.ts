/**
 * The app's version, as written in package.json at build time. People quote it
 * when they report a problem, so Settings > About shows it. Tests that do not
 * define the build constant get "dev" instead of a crash.
 */
export const getAppVersion = (): string =>
  typeof __APP_VERSION__ === "string" && __APP_VERSION__
    ? __APP_VERSION__
    : "dev";
