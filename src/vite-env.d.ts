/// <reference types="vite/client" />
declare const __APP_VERSION__: string;

/** One language's text, made by `scripts/translationBundles.mjs`. */
declare module "virtual:translations/*" {
  const translations: Record<string, unknown>;
  export default translations;
}
