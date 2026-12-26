import type { AreaTranslations } from "./types";

/** "Sync now" in the header menu and the desktop "Check for updates" row. */
const words = (syncNow: string, lastSynced: string, checkUpdates: string) => ({
  housekeeping: { syncNow, lastSynced, checkUpdates },
});

export const housekeepingWords: AreaTranslations = {
  en: words("Sync now", "Last synced {{time}}", "Check for updates"),
  es: words(
    "Sincronizar ahora",
    "Última sincronización: {{time}}",
    "Buscar actualizaciones",
  ),
  zh: words("立即同步", "上次同步：{{time}}", "检查更新"),
  nl: words(
    "Nu synchroniseren",
    "Laatst gesynchroniseerd: {{time}}",
    "Controleren op updates",
  ),
  ta: words(
    "இப்போது ஒத்திசை",
    "கடைசியாக ஒத்திசைத்தது: {{time}}",
    "புதுப்பிப்புகளைச் சரிபார்",
  ),
};
