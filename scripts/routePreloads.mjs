/**
 * The website starts with one script, which then asks for the page's own
 * files. On a phone connection that second round trip delays the first real
 * content. This adds a small script to index.html that asks for them at once,
 * based on the address being opened.
 *
 * `routes` maps a path to the source files (from the project root) of the
 * components it lazy-loads, and `images` to a picture shown first.
 */
export function routePreloadsPlugin({ routes, images = {} }) {
  return {
    name: "route-preloads",
    apply: (_config, env) => env.command === "build" && env.mode !== "app",
    transformIndexHtml: {
      order: "post",
      handler(html, { bundle }) {
        if (!bundle) return html;
        const script = buildPreloadScript(bundle, { routes, images });
        return html.replace("</head>", `  <script>${script}</script>\n</head>`);
      },
    },
  };
}

export function buildPreloadScript(bundle, { routes, images = {} }) {
  const outputs = Object.values(bundle);
  const chunks = outputs.filter((output) => output.type === "chunk");
  const entries = new Set(
    chunks.filter((chunk) => chunk.isEntry).map((chunk) => chunk.fileName),
  );

  /** A chunk with everything it imports, minus what index.html already loads. */
  const collect = (fileName, found) => {
    if (entries.has(fileName) || found.has(fileName)) return;
    found.add(fileName);
    for (const imported of bundle[fileName]?.imports ?? []) {
      collect(imported, found);
    }
  };

  const files = [];
  const indexOf = (file) => {
    if (!files.includes(file)) files.push(file);
    return files.indexOf(file);
  };

  const pages = {};
  for (const [route, sources] of Object.entries(routes)) {
    const found = new Set();
    for (const source of sources) {
      const chunk = chunks.find((c) =>
        c.facadeModuleId?.endsWith(`/${source}`),
      );
      // A renamed page must not lose its head start without anyone noticing.
      if (!chunk) throw new Error(`route-preloads: no chunk for ${source}`);
      collect(chunk.fileName, found);
    }
    pages[route] = [...found].map(indexOf);
  }

  const pictures = {};
  for (const [route, source] of Object.entries(images)) {
    const asset = outputs.find(
      (output) =>
        output.type === "asset" && output.originalFileNames?.includes(source),
    );
    if (!asset) throw new Error(`route-preloads: no image for ${source}`);
    pictures[route] = asset.fileName;
  }

  return (
    `(function(f,p,i){` +
    `var r=location.pathname.replace(/(.)\\/$/,"$1");` +
    `function add(rel,href,as){var l=document.createElement("link");l.rel=rel;` +
    `if(as){l.as=as;l.fetchPriority="high"}else l.crossOrigin="";` +
    `l.href="/"+href;document.head.appendChild(l)}` +
    `if(Object.hasOwn(i,r))add("preload",i[r],"image");` +
    `if(Object.hasOwn(p,r))p[r].forEach(function(n){add("modulepreload",f[n])})` +
    `})(${JSON.stringify(files)},${JSON.stringify(pages)},${JSON.stringify(pictures)})`
  );
}
