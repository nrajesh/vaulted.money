/**
 * The Content-Security-Policy written into the production build (vite.config.ts).
 *
 * connect-src uses the https: wildcard because users configure arbitrary BYOK
 * AI endpoints, so a hardcoded allowlist would break custom providers.
 * script, style, font and frame stay tightly scoped.
 *
 * Vercel injects its feedback toolbar (https://vercel.live) into preview
 * deployments only. Pass `vercelPreview: true` for those builds so the toolbar
 * is not blocked; the policy of the real site and of every other build is
 * unchanged.
 */
export function buildContentSecurityPolicy({ vercelPreview = false } = {}) {
  const toolbar = vercelPreview ? " https://vercel.live" : "";
  const connectSrc = [
    "'self'",
    "https:",
    "http://localhost:*",
    "http://127.0.0.1:*",
    // The preview toolbar's live connection.
    ...(vercelPreview ? ["wss://ws-us3.pusher.com"] : []),
  ].join(" ");

  return (
    [
      "default-src 'self'",
      // wasm-unsafe-eval: bill scanning compiles its OCR engine (WebAssembly).
      `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${toolbar}`,
      `style-src 'self' 'unsafe-inline'${toolbar}`,
      "img-src 'self' data: blob: https:",
      `connect-src ${connectSrc}`,
      `frame-src 'self'${toolbar}`,
      "worker-src 'self' blob:",
      `font-src 'self' data:${toolbar}${vercelPreview ? " https://assets.vercel.com" : ""}`,
    ].join("; ") + ";"
  );
}
