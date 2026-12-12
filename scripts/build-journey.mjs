/**
 * Builds the "journey" film (vaulted.money/journey/): a self-playing timeline
 * of the project, from `marketing/journey/` (template and data) into
 * `<outDir>/journey/`. Website only: the Vite build calls it after the web
 * build, never for the apps.
 *
 * Run by hand to preview: `node scripts/build-journey.mjs <outDir>`.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import QRCode from "qrcode";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = path.join(root, "marketing", "journey");
const icons = path.join(root, "documentation", "store-icons");

// Store icon for the middle of each store's QR code, and a dark shade of the
// store's colour for its corner squares (each at least 4.5:1 on white).
const STORE_STYLE = {
  "App Store": { icon: "apple-app-store", eye: "#0066cc" },
  "Google Play": { icon: "google-play", eye: "#01875f" },
  "Microsoft Store": { icon: "microsoft-store", eye: "#0067b8" },
  Polar: { icon: "polar", eye: "#4b38c9" },
};

const round = (value) => Math.round(value * 100) / 100;

/**
 * A QR code drawn as SVG and themed on its store: rounded corner squares in
 * the store's colour and the store icon in a badge in the middle. Error
 * correction level H lets the badge cover the centre and still scan.
 */
export function storeQrSvg(url, storeName) {
  const style = STORE_STYLE[storeName];
  if (!style) throw new Error(`No QR style for store "${storeName}"`);
  const { size: n, data } = QRCode.create(url, {
    errorCorrectionLevel: "H",
  }).modules;
  const badge = Math.round(n * 0.26) | 1; // odd, so it centres on a module
  const b0 = Math.floor((n - badge) / 2);
  const inEye = (x, y) =>
    (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
  const inBadge = (x, y) =>
    x >= b0 - 1 && x <= b0 + badge && y >= b0 - 1 && y <= b0 + badge;

  const dots = [];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (data[y * n + x] && !inEye(x, y) && !inBadge(x, y)) {
        dots.push(`M${x + 0.08} ${y + 0.08}h.84v.84h-.84z`);
      }
    }
  }
  let eyes = "";
  for (const [ex, ey] of [
    [0, 0],
    [n - 7, 0],
    [0, n - 7],
  ]) {
    eyes +=
      `<rect x="${ex + 0.5}" y="${ey + 0.5}" width="6" height="6" rx="1.6" fill="none" stroke="${style.eye}"/>` +
      `<rect x="${ex + 2}" y="${ey + 2}" width="3" height="3" rx=".9" fill="${style.eye}"/>`;
  }
  const icon = fs.readFileSync(path.join(icons, `${style.icon}.svg`), "utf8");
  const inner = icon.match(/<svg[^>]*>([\s\S]*)<\/svg>/)[1].trim();
  const pad = badge * 0.14;
  const badgeSvg =
    `<rect x="${b0}" y="${b0}" width="${badge}" height="${badge}" rx="${round(badge * 0.24)}" fill="#fff" stroke="${style.eye}" stroke-width=".35"/>` +
    `<svg x="${round(b0 + pad)}" y="${round(b0 + pad)}" width="${round(badge - 2 * pad)}" height="${round(badge - 2 * pad)}" viewBox="0 0 32 32">${inner}</svg>`;
  return `<svg viewBox="0 0 ${n} ${n}" aria-hidden="true"><path fill="#0b1226" d="${dots.join("")}"/>${eyes}${badgeSvg}</svg>`;
}

/** Writes `<outDir>/journey/index.html` and `<outDir>/journey/timeline.json`. */
export function buildJourney(outDir) {
  const data = JSON.parse(
    fs.readFileSync(path.join(source, "timeline.json"), "utf8"),
  );
  const target = path.join(outDir, "journey");
  fs.mkdirSync(target, { recursive: true });
  fs.writeFileSync(
    path.join(target, "timeline.json"),
    `${JSON.stringify(data, null, 2)}\n`,
  );
  // `</` is escaped so the data can never close the script tag it sits in.
  const inline = JSON.stringify(data).replace(/<\//g, "<\\/");
  const qrs = JSON.stringify(
    data.links.stores.map((store) => storeQrSvg(store.url, store.store)),
  );
  const html = fs
    .readFileSync(path.join(source, "template.html"), "utf8")
    .replace("/*DATA*/", () => inline)
    .replace("/*QR*/", () => qrs);
  fs.writeFileSync(path.join(target, "index.html"), html);
  return { bytes: html.length, events: data.events.length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const outDir = path.resolve(process.argv[2] ?? path.join(root, "dist"));
  const { bytes, events } = buildJourney(outDir);
  console.log(`journey: ${bytes} bytes, ${events} events -> ${outDir}/journey`);
}
