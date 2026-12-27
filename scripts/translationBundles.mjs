import path from "node:path";
import { fileURLToPath } from "node:url";
import { runnerImport } from "vite";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = path.resolve(ROOT, "src/i18n/resources.ts");
const PREFIX = "virtual:translations/";

/**
 * Serves each language as its own module (`virtual:translations/nl`), so a
 * visitor downloads the language they read instead of all five.
 *
 * The source files keep every language side by side for reviewers; this runs
 * them once at build time and hands out the merged result per language.
 */
export function translationBundlesPlugin() {
  let loading;
  const load = () =>
    (loading ??= runnerImport(SOURCE, {
      root: ROOT,
      configFile: false,
      logLevel: "silent",
      resolve: { alias: { "@": path.resolve(ROOT, "src") } },
    }));

  return {
    name: "translation-bundles",
    resolveId(id) {
      return id.startsWith(PREFIX) ? `\0${id}` : undefined;
    },
    async load(id) {
      if (!id.startsWith(`\0${PREFIX}`)) return undefined;
      const language = id.slice(PREFIX.length + 1);
      const { module, dependencies } = await load();
      const bundle = module.resources[language]?.translation;
      if (!bundle) throw new Error(`No translations for "${language}"`);
      for (const file of [SOURCE, ...dependencies]) {
        this.addWatchFile(path.resolve(ROOT, file));
      }
      // JSON.parse of a string starts faster than a large object literal.
      const json = JSON.stringify(JSON.stringify(bundle));
      return `export default JSON.parse(${json});`;
    },
    // Development: an edited translation file shows after a page reload.
    handleHotUpdate({ file, server }) {
      if (!file.startsWith(path.resolve(ROOT, "src/i18n") + path.sep)) return;
      loading = undefined;
      for (const [id, module] of server.moduleGraph.idToModuleMap) {
        if (id.startsWith(`\0${PREFIX}`)) {
          server.moduleGraph.invalidateModule(module);
        }
      }
      server.ws.send({ type: "full-reload" });
    },
  };
}
