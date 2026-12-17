import type { AreaTranslations } from "./types";

/**
 * The merged "Backup & data" page: its menu name, subtitle and three tabs.
 * Machine-written for es, zh, nl and ta: ask a native speaker to review.
 */
export const backupData: AreaTranslations = {
  en: {
    backupData: {
      nav: "Backup & data",
      subtitle: "Back up, export, reset or try demo data.",
      tabsLabel: "Backup and data sections",
      tabs: {
        automatic: "Automatic",
        manual: "Manual",
        reset: "Reset & demo",
      },
    },
  },
  es: {
    backupData: {
      nav: "Copias y datos",
      subtitle: "Haz copias, exporta, restablece o prueba datos de ejemplo.",
      tabsLabel: "Secciones de copias y datos",
      tabs: {
        automatic: "Automáticas",
        manual: "Manuales",
        reset: "Restablecer y demo",
      },
    },
  },
  zh: {
    backupData: {
      nav: "备份与数据",
      subtitle: "备份、导出、重置或试用演示数据。",
      tabsLabel: "备份与数据分区",
      tabs: {
        automatic: "自动",
        manual: "手动",
        reset: "重置与演示",
      },
    },
  },
  nl: {
    backupData: {
      nav: "Back-up en gegevens",
      subtitle:
        "Back-ups maken, exporteren, resetten of demogegevens proberen.",
      tabsLabel: "Onderdelen van back-up en gegevens",
      tabs: {
        automatic: "Automatisch",
        manual: "Handmatig",
        reset: "Reset en demo",
      },
    },
  },
  ta: {
    backupData: {
      nav: "காப்புப்பிரதி & தரவு",
      subtitle:
        "காப்புப்பிரதி எடுக்கவும், ஏற்றுமதி செய்யவும், மீட்டமைக்கவும் அல்லது டெமோ தரவை முயற்சிக்கவும்.",
      tabsLabel: "காப்புப்பிரதி மற்றும் தரவு பிரிவுகள்",
      tabs: {
        automatic: "தானியங்கி",
        manual: "கைமுறை",
        reset: "மீட்டமை & டெமோ",
      },
    },
  },
};
