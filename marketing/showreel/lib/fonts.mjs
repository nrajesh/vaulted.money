import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

// Fonts: Latin subsets, downloaded once and served locally afterwards.
export async function ensureFonts(OUT) {
  const cssPath = path.join(OUT, "fonts.css");
  if (existsSync(cssPath)) return;
  mkdirSync(path.join(OUT, "fonts"), { recursive: true });
  const css = await (
    await fetch(
      "https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400..900&family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400..600&display=block",
      {
        headers: {
          "user-agent":
            "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36",
        },
      },
    )
  ).text();
  const blocks = [
    ...css.matchAll(/\/\* ([\w-]+) \*\/\s*(@font-face \{[^}]+\})/g),
  ]
    .filter(([, subset]) => subset === "latin")
    .map(([, , block]) => block);
  const local = [];
  for (const block of blocks) {
    const url = block.match(/url\((https:[^)]+)\)/)[1];
    const file = url.split("/").pop();
    writeFileSync(
      path.join(OUT, "fonts", file),
      Buffer.from(await (await fetch(url)).arrayBuffer()),
    );
    local.push(block.replace(url, `fonts/${file}`));
  }
  if (!local.length) throw new Error("No font faces in the Google Fonts reply");
  writeFileSync(cssPath, local.join("\n"));
}
