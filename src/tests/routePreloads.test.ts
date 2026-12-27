import { afterEach, describe, expect, it } from "vitest";
// @ts-expect-error -- plain .mjs script without type declarations
import { buildPreloadScript } from "../../scripts/routePreloads.mjs";

const chunk = (fileName: string, source: string, imports: string[] = []) => ({
  type: "chunk",
  fileName,
  facadeModuleId: `/project/${source}`,
  isEntry: source === "index.html",
  imports,
});

const bundle = {
  "assets/index.js": chunk("assets/index.js", "index.html"),
  "assets/Home.js": chunk("assets/Home.js", "src/pages/HomePage.tsx", [
    "assets/index.js",
    "assets/button.js",
  ]),
  "assets/button.js": chunk("assets/button.js", "src/button.tsx"),
  "assets/film.webp": {
    type: "asset",
    fileName: "assets/film.webp",
    originalFileNames: ["src/assets/film.webp"],
  },
};
const options = {
  routes: { "/": ["src/pages/HomePage.tsx"] },
  images: { "/": "src/assets/film.webp" },
};

const openAt = (path: string) => {
  window.history.pushState({}, "", path);
  new Function(buildPreloadScript(bundle, options))();
  return [...document.head.querySelectorAll("link")].map((link) =>
    link.getAttribute("href"),
  );
};

describe("route preloads", () => {
  afterEach(() => {
    document.head.replaceChildren();
    window.history.pushState({}, "", "/");
  });

  it("asks for the page's picture, script and what that script needs", () => {
    expect(openAt("/")).toEqual([
      "/assets/film.webp",
      "/assets/Home.js",
      "/assets/button.js",
    ]);
  });

  it("asks for nothing on a page it does not know", () => {
    expect(openAt("/settings")).toEqual([]);
  });

  it("fails the build when a page was renamed", () => {
    expect(() =>
      buildPreloadScript(bundle, { routes: { "/x": ["src/pages/Gone.tsx"] } }),
    ).toThrow(/Gone/);
  });
});
