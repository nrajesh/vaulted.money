import type { AreaTranslations } from "./types";

/** Where an exported file went, on phones. */
const words = (iphone: string, android: string) => ({
  exportLocation: { iphone, android },
});

export const exportLocationWords: AreaTranslations = {
  en: words(
    "Saved in Files, On My iPhone, Vaulted Money: {{name}}",
    "Saved to your Documents folder: {{name}}",
  ),
  es: words(
    "Guardado en Archivos, En mi iPhone, Vaulted Money: {{name}}",
    "Guardado en tu carpeta Documentos: {{name}}",
  ),
  zh: words(
    "已保存到“文件”、“我的 iPhone”、Vaulted Money：{{name}}",
    "已保存到“文档”文件夹：{{name}}",
  ),
  nl: words(
    "Opgeslagen in Bestanden, Op mijn iPhone, Vaulted Money: {{name}}",
    "Opgeslagen in je map Documenten: {{name}}",
  ),
  ta: words(
    "Files, On My iPhone, Vaulted Money-இல் சேமிக்கப்பட்டது: {{name}}",
    "உங்கள் Documents கோப்புறையில் சேமிக்கப்பட்டது: {{name}}",
  ),
};
