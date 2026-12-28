import "./zodConfig";
import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { languageReady } from "@/i18n/config";
import { Capacitor } from "@capacitor/core";
import { isElectron } from "@/utils/electron";
import { acceptDecimalComma } from "@/utils/decimalComma";
import { startSecureSecrets } from "@/lib/secureSecretsStartup";
import { startQuickHide } from "@/lib/quickHideStartup";

// Suppress Recharts ResponsiveContainer annoying warning
const originalWarn = console.warn;
console.warn = (...args: unknown[]) => {
  if (
    typeof args[0] === "string" &&
    args[0].includes("The width(-1) and height(-1)")
  ) {
    return;
  }
  originalWarn(...args);
};

// Mark the installed apps (iOS, Android, desktop) so globals.css can turn off
// browser-only behaviour there, such as rubber-band scrolling of the page.
if (Capacitor.isNativePlatform() || isElectron()) {
  document.documentElement.dataset.shell = "app";
}

// A keypad with only a comma must work in every amount field.
acceptDecimalComma(document);

// App Store preview recording only (marketing/app-preview): a build made
// with VITE_PREVIEW_AUTOPLAY=1 plays the preview story by itself. Vite drops
// this branch, and the module, from every other build.
if (import.meta.env.VITE_PREVIEW_AUTOPLAY === "1") {
  void import("@/marketing/previewAutoplay").then((m) =>
    m.startPreviewAutoplay(),
  );
}

// On phones the secure store and the app lock start before the first screen,
// so locked content is never drawn. Elsewhere this returns at once.
void startSecureSecrets()
  .catch((error) => console.error("Secure secrets did not start", error))
  .then(() => startQuickHide())
  .catch((error) => console.error("Quick hide did not start", error))
  .then(() => languageReady)
  .then(() => {
    createRoot(document.getElementById("root")!).render(
      <React.StrictMode>
        <ThemeProvider defaultTheme="system" storageKey="vite-ui-theme">
          <App />
        </ThemeProvider>
      </React.StrictMode>,
    );
  });
