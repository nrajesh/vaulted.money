import type { AreaTranslations } from "./types";

/** Locked PDFs, and saying when a scan is done. */
const words = (
  [title, about, label, wrong, open]: string[],
  [complete, completeNothing]: string[],
) => ({
  pdfPassword: { title, about, label, wrong, open },
  billScan: { complete, completeNothing },
});

export const lockedBillWords: AreaTranslations = {
  en: words(
    [
      "Locked PDF",
      "Enter the password for {{fileName}}. It is only used to open the file and is not saved.",
      "Password",
      "That password did not open the file.",
      "Open",
    ],
    [
      "Scan complete. Filled in: {{fields}}.",
      "Scan complete. The bill is attached, but nothing could be read from it.",
    ],
  ),
  es: words(
    [
      "PDF protegido",
      "Escribe la contraseña de {{fileName}}. Solo se usa para abrir el archivo y no se guarda.",
      "Contraseña",
      "Esa contraseña no abre el archivo.",
      "Abrir",
    ],
    [
      "Escaneo completado. Rellenado: {{fields}}.",
      "Escaneo completado. La factura está adjunta, pero no se pudo leer nada en ella.",
    ],
  ),
  zh: words(
    [
      "PDF 已加密",
      "请输入 {{fileName}} 的密码。密码仅用于打开文件，不会保存。",
      "密码",
      "密码错误，无法打开文件。",
      "打开",
    ],
    [
      "扫描完成。已填写：{{fields}}。",
      "扫描完成。账单已附加，但未能从中读取任何内容。",
    ],
  ),
  nl: words(
    [
      "Vergrendelde PDF",
      "Voer het wachtwoord van {{fileName}} in. Het wordt alleen gebruikt om het bestand te openen en niet bewaard.",
      "Wachtwoord",
      "Met dat wachtwoord ging het bestand niet open.",
      "Openen",
    ],
    [
      "Scan voltooid. Ingevuld: {{fields}}.",
      "Scan voltooid. De bon is bijgevoegd, maar er kon niets van worden gelezen.",
    ],
  ),
  ta: words(
    [
      "பூட்டப்பட்ட PDF",
      "{{fileName}} இன் கடவுச்சொல்லை உள்ளிடவும். கோப்பைத் திறக்க மட்டுமே பயன்படும், சேமிக்கப்படாது.",
      "கடவுச்சொல்",
      "அந்தக் கடவுச்சொல் கோப்பைத் திறக்கவில்லை.",
      "திற",
    ],
    [
      "ஸ்கேன் முடிந்தது. நிரப்பப்பட்டவை: {{fields}}.",
      "ஸ்கேன் முடிந்தது. பில் இணைக்கப்பட்டது, ஆனால் அதிலிருந்து எதையும் படிக்க முடியவில்லை.",
    ],
  ),
};

export const unsavedWords: AreaTranslations = {
  en: { unsaved: { discard: "Discard the changes you made?" } },
  es: { unsaved: { discard: "¿Descartar los cambios que hiciste?" } },
  zh: { unsaved: { discard: "放弃你所做的更改？" } },
  nl: { unsaved: { discard: "Je wijzigingen weggooien?" } },
  ta: { unsaved: { discard: "நீங்கள் செய்த மாற்றங்களை நிராகரிக்கவா?" } },
};

const importWords = (running: string, orphaned: string) => ({
  importOptions: { running, orphaned },
});

export const importProgressWords: AreaTranslations = {
  en: importWords(
    "Importing… please wait.",
    "Records left out because their ledger is not in the file: {{count}}.",
  ),
  es: importWords(
    "Importando… espera un momento.",
    "Registros omitidos porque su libro no está en el archivo: {{count}}.",
  ),
  zh: importWords(
    "正在导入…请稍候。",
    "因文件中没有对应账本而略过的记录：{{count}}。",
  ),
  nl: importWords(
    "Bezig met importeren… even geduld.",
    "Overgeslagen omdat hun grootboek niet in het bestand staat: {{count}}.",
  ),
  ta: importWords(
    "இறக்குமதி செய்யப்படுகிறது… காத்திருக்கவும்.",
    "கோப்பில் அவற்றின் பேரேடு இல்லாததால் விடப்பட்ட பதிவுகள்: {{count}}.",
  ),
};
