/**
 * Browser stand-ins for what cli/vaulted.mjs imports from Node, so the practice
 * terminal runs the real tool. Wired up by src/plugins/vaulted-cli.mjs.
 */
export const realpathSync = (path) => path;
export const basename = (path) => path.split(/[/\\]/).pop();

/** Never used: the practice terminal hands the tool its own files (see practice.mjs). */
export const readFileSync = () => {
  throw new Error("There are no files here.");
};
export const writeFileSync = readFileSync;
export const pathToFileURL = (path) => new URL(`file://${path}`);
/** Never called: the practice session passes its own way of asking. */
export const createInterface = () => {
  throw new Error("There is no terminal to ask in.");
};
/** The practice books need no token; the address only has to be a valid one. */
export const loadConnection = () => ({ baseUrl: "http://127.0.0.1:47821/api/v1", token: "practice" });

/** The part of node:util's parseArgs the tool uses (strict, long options, one short one). */
export function parseArgs({ args, options }) {
  const values = {};
  const positionals = [];
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === "--") {
      positionals.push(...args.slice(i + 1));
      break;
    }
    if (!arg.startsWith("-") || arg === "-") {
      positionals.push(arg);
      continue;
    }
    const equals = arg.startsWith("--") ? arg.indexOf("=") : -1;
    const flag = equals === -1 ? arg : arg.slice(0, equals);
    const name = flag.startsWith("--")
      ? flag.slice(2)
      : Object.keys(options).find((key) => options[key].short === flag.slice(1));
    const option = Object.hasOwn(options, name ?? "") ? options[name] : undefined;
    if (!option) throw new Error(`Unknown option '${flag}'`);
    if (option.type === "boolean") {
      if (equals !== -1) throw new Error(`Option '--${name}' does not take an argument`);
      values[name] = true;
    } else if (equals !== -1) {
      values[name] = arg.slice(equals + 1);
    } else {
      const value = args[i + 1];
      if (value === undefined) throw new Error(`Option '--${name} <value>' argument missing`);
      if (value.startsWith("-") && value !== "-") {
        throw new Error(`Option '--${name}' argument is ambiguous.\nTo give a value that starts with a dash, write '--${name}=${value}'.`);
      }
      values[name] = value;
      i += 1;
    }
  }
  return { values, positionals };
}
