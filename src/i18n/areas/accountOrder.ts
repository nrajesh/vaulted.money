import type { AreaTranslations } from "./types";

/** Hiding accounts and putting them in one's own order. */
const words = (
  [hide, show, moveUp, moveDown]: string[],
  [showHidden, hideHidden, hidden, hiddenGroup]: string[],
  [visibleBalance, totalBalance, hiddenCount]: string[],
) => ({
  accounts: {
    hide,
    show,
    moveUp,
    moveDown,
    showHidden,
    hideHidden,
    hidden,
    hiddenGroup,
    visibleBalance,
    totalBalance,
    hiddenCount,
  },
});

export const accountOrderWords: AreaTranslations = {
  en: words(
    ["Hide account", "Show account", "Move up", "Move down"],
    ["Show hidden", "Leave hidden out", "Hidden", "Hidden accounts"],
    ["Visible balance", "Total balance", "{{count}} hidden"],
  ),
  es: words(
    ["Ocultar cuenta", "Mostrar cuenta", "Subir", "Bajar"],
    ["Mostrar ocultas", "No mostrar ocultas", "Oculta", "Cuentas ocultas"],
    ["Saldo visible", "Saldo total", "{{count}} ocultas"],
  ),
  zh: words(
    ["隐藏账户", "显示账户", "上移", "下移"],
    ["显示已隐藏", "不显示已隐藏", "已隐藏", "已隐藏的账户"],
    ["可见余额", "总余额", "已隐藏 {{count}} 个"],
  ),
  nl: words(
    ["Rekening verbergen", "Rekening tonen", "Omhoog", "Omlaag"],
    [
      "Verborgen tonen",
      "Verborgen weglaten",
      "Verborgen",
      "Verborgen rekeningen",
    ],
    ["Zichtbaar saldo", "Totaalsaldo", "{{count}} verborgen"],
  ),
  ta: words(
    ["கணக்கை மறை", "கணக்கைக் காட்டு", "மேலே நகர்த்து", "கீழே நகர்த்து"],
    ["மறைத்தவற்றைக் காட்டு", "மறைத்தவற்றை விடு", "மறைக்கப்பட்டது", "மறைத்த கணக்குகள்"],
    ["காணும் இருப்பு", "மொத்த இருப்பு", "{{count}} மறைக்கப்பட்டவை"],
  ),
};
