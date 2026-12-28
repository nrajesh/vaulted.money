/**
 * Opens the real desktop app on a throwaway profile with only the demo's
 * "Home Budget" in it, on the pretend date, with its Local API on, and leaves
 * it open. For taking pictures of another program (LM Studio) that talks to
 * Vaulted Money, without that program ever seeing anyone's own ledgers.
 *
 *   node demo-app.cjs        # Ctrl+C closes it and deletes the profile
 *
 * Give the other program this tool server (the token only opens this copy):
 *   command: node, args: [<repo>/mcp/server.mjs],
 *   env: { VM_BASE_URL: "http://127.0.0.1:47931/api/v1", VM_TOKEN: <printed> }
 */
const fs = require("fs");
const path = require("path");
const { createStage } = require("./lib/stage.cjs");

const PORT = 47931;
const TOKEN = "demo-token-".padEnd(40, "x");
const OUT = path.join(__dirname, "out/demo-app");
const api = async (method, route, body) => {
  const res = await fetch(`http://127.0.0.1:${PORT}/api/v1${route}`, {
    method,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      "Content-Type": "application/json",
    },
    body: body && JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${method} ${route}: ${res.status}`);
  return res.status === 204 ? null : res.json();
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const stage = await createStage({
    baseUrl: process.env.BASE_URL || "http://127.0.0.1:5199",
    outDir: OUT,
    assets: { logoLight: "", logoDark: "", qr: "" },
    endCard: { title: "", tagline: "", badges: [], url: "" },
    desktop: true,
    film: false,
    localApi: { enabled: true, port: PORT, token: TOKEN },
    setup: async () => {
      const { data } = await api("GET", "/ledgers");
      for (const ledger of data)
        if (ledger.name !== "Home Budget")
          await api("DELETE", `/ledgers/${ledger.id}`, {
            confirm_delete: true,
          });
    },
  });
  console.log(`Ready: Home Budget on port ${PORT}, token ${TOKEN}`);
  const close = async () => {
    await stage.finish().catch(() => {});
    process.exit(0);
  };
  process.on("SIGINT", close);
  process.on("SIGTERM", close);
  stage.page.on("close", close);
})().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
