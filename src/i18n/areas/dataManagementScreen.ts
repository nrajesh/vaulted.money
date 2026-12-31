import type { AreaTranslations } from "./types";

/**
 * The Data management screen. Machine-written: ask a native speaker to review.
 */
export const dataManagementScreen: AreaTranslations = {
  en: {
    dataManagement: {
      title: "Data",
      subtitle: "Export, import, and schedule backups for your data.",
      manual: {
        title: "Manual backup & restore",
        description:
          "Export your data to a local file immediately, or restore from a previous backup.",
        importantTitle: "Important",
        importantBody:
          "Clearing your browser data deletes your records. Export backups regularly.",
        exportBackup: "Export backup",
        exportEncrypted: "Export encrypted",
        importBackup: "Import backup",
      },
      reset: {
        title: "Reset all data",
        description:
          "Permanently delete all transaction, payee, and account records.",
        confirmTitle: "Are you sure you want to reset all data?",
        confirmDescription:
          "This action cannot be undone. All your transaction, payee, and account data for ALL ledgers will be permanently deleted.",
        confirmButton: "Reset data",
        done: "All application data has been reset.",
        failed: "Reset failed: {{message}}",
      },
      demo: {
        title: "Generate demo data",
        description:
          "Generate diverse demo transactions. This will clear existing data first.",
        button: "Generate data",
        confirmTitle: "Generate new demo data?",
        confirmDescription:
          "Replaces all your transactions with demo data. This can't be undone.",
        confirmButton: "Generate",
      },
      export: {
        description: "Vaulted Money Full Backup (All Ledgers)",
        descriptionEncrypted: "Vaulted Money Full Backup (Encrypted)",
        backupSaved: "Backup saved.",
        savedWithBills_one: "Backup saved with {{count}} attached bill.",
        savedWithBills_other: "Backup saved with {{count}} attached bills.",
        inDownloads: "Backup sent to your browser's downloads: {{name}}",
        billsLeftOut_one:
          "{{count}} attached bill is not on this device yet, so it is not in the backup.",
        billsLeftOut_other:
          "{{count}} attached bills are not on this device yet, so they are not in the backup.",
        failed: "Export failed: {{message}}",
        encryptionFailed: "Encryption failed: {{message}}",
      },
      import: {
        done: "Data imported successfully!",
        encryptedDone: "Encrypted data imported successfully!",
        failed: "Import failed",
      },
      encrypt: {
        title: "Encrypt backup",
        description:
          "Enter a password to encrypt your backup file. You will need this password to restore your data.",
        confirm: "Encrypt & download",
      },
      decrypt: {
        title: "Decrypt backup",
        description: "This file is encrypted. Enter its password.",
        confirm: "Decrypt & import",
      },
    },
  },
  es: {
    dataManagement: {
      title: "Datos",
      subtitle: "Exporta, importa y programa copias de seguridad de tus datos.",
      manual: {
        title: "Copia de seguridad y restauración manual",
        description:
          "Exporta tus datos a un archivo local de inmediato o restaura desde una copia anterior.",
        importantTitle: "Importante",
        importantBody:
          "Borrar los datos del navegador elimina tus registros. Exporta copias de seguridad con regularidad.",
        exportBackup: "Exportar copia",
        exportEncrypted: "Exportar cifrado",
        importBackup: "Importar copia",
      },
      reset: {
        title: "Restablecer todos los datos",
        description:
          "Elimina de forma permanente todas las transacciones, beneficiarios y cuentas.",
        confirmTitle: "¿Seguro que quieres restablecer todos los datos?",
        confirmDescription:
          "Esta acción no se puede deshacer. Todos los datos de transacciones, beneficiarios y cuentas de TODOS los libros se eliminarán de forma permanente.",
        confirmButton: "Restablecer datos",
        done: "Todos los datos de la aplicación se han restablecido.",
        failed: "Error al restablecer: {{message}}",
      },
      demo: {
        title: "Generar datos de demostración",
        description:
          "Genera transacciones de demostración variadas. Antes se borrarán los datos existentes.",
        button: "Generar datos",
        confirmTitle: "¿Generar nuevos datos de demostración?",
        confirmDescription:
          "Sustituye todas tus transacciones por datos de demostración. No se puede deshacer.",
        confirmButton: "Generar",
      },
      export: {
        description:
          "Copia de seguridad completa de Vaulted Money (todos los libros)",
        descriptionEncrypted:
          "Copia de seguridad completa de Vaulted Money (cifrada)",
        backupSaved: "Copia de seguridad guardada.",
        savedWithBills_one:
          "Copia de seguridad guardada con {{count}} factura adjunta.",
        savedWithBills_other:
          "Copia de seguridad guardada con {{count}} facturas adjuntas.",
        inDownloads:
          "Copia de seguridad enviada a las descargas del navegador: {{name}}",
        billsLeftOut_one:
          "{{count}} factura adjunta aún no está en este dispositivo, así que no está en la copia.",
        billsLeftOut_other:
          "{{count}} facturas adjuntas aún no están en este dispositivo, así que no están en la copia.",
        failed: "Error al exportar: {{message}}",
        encryptionFailed: "Error al cifrar: {{message}}",
      },
      import: {
        done: "¡Datos importados correctamente!",
        encryptedDone: "¡Datos cifrados importados correctamente!",
        failed: "Error al importar",
      },
      encrypt: {
        title: "Cifrar copia de seguridad",
        description:
          "Introduce una contraseña para cifrar tu copia de seguridad. La necesitarás para restaurar tus datos.",
        confirm: "Cifrar y descargar",
      },
      decrypt: {
        title: "Descifrar copia de seguridad",
        description: "Este archivo está cifrado. Introduce su contraseña.",
        confirm: "Descifrar e importar",
      },
    },
  },
  zh: {
    dataManagement: {
      title: "数据",
      subtitle: "导出、导入并计划备份您的数据。",
      manual: {
        title: "手动备份与恢复",
        description: "立即将数据导出为本地文件，或从之前的备份恢复。",
        importantTitle: "重要提示",
        importantBody: "清除浏览器数据会删除您的记录。请定期导出备份。",
        exportBackup: "导出备份",
        exportEncrypted: "导出加密文件",
        importBackup: "导入备份",
      },
      reset: {
        title: "重置所有数据",
        description: "永久删除所有交易、收款方和账户记录。",
        confirmTitle: "确定要重置所有数据吗？",
        confirmDescription:
          "此操作无法撤销。所有账本的全部交易、收款方和账户数据都将被永久删除。",
        confirmButton: "重置数据",
        done: "应用的所有数据已重置。",
        failed: "重置失败：{{message}}",
      },
      demo: {
        title: "生成演示数据",
        description: "生成多样的演示交易。这将先清除现有数据。",
        button: "生成数据",
        confirmTitle: "生成新的演示数据？",
        confirmDescription: "用演示数据替换您的全部交易。此操作无法撤销。",
        confirmButton: "生成",
      },
      export: {
        description: "Vaulted Money 完整备份（所有账本）",
        descriptionEncrypted: "Vaulted Money 完整备份（已加密）",
        backupSaved: "备份已保存。",
        savedWithBills_one: "备份已保存，包含 {{count}} 张附加账单。",
        savedWithBills_other: "备份已保存，包含 {{count}} 张附加账单。",
        inDownloads: "备份已发送到浏览器的下载：{{name}}",
        billsLeftOut_one:
          "{{count}} 张附加账单尚未到达此设备，因此不在备份中。",
        billsLeftOut_other:
          "{{count}} 张附加账单尚未到达此设备，因此不在备份中。",
        failed: "导出失败：{{message}}",
        encryptionFailed: "加密失败：{{message}}",
      },
      import: {
        done: "数据导入成功！",
        encryptedDone: "加密数据导入成功！",
        failed: "导入失败",
      },
      encrypt: {
        title: "加密备份",
        description: "输入密码以加密备份文件。恢复数据时需要此密码。",
        confirm: "加密并下载",
      },
      decrypt: {
        title: "解密备份",
        description: "此文件已加密。请输入密码。",
        confirm: "解密并导入",
      },
    },
  },
  nl: {
    dataManagement: {
      title: "Gegevens",
      subtitle: "Exporteer, importeer en plan back-ups van je gegevens.",
      manual: {
        title: "Handmatige back-up en herstel",
        description:
          "Exporteer je gegevens direct naar een lokaal bestand of herstel vanuit een eerdere back-up.",
        importantTitle: "Belangrijk",
        importantBody:
          "Als je je browsergegevens wist, ben je je administratie kwijt. Exporteer regelmatig een back-up.",
        exportBackup: "Back-up exporteren",
        exportEncrypted: "Versleuteld exporteren",
        importBackup: "Back-up importeren",
      },
      reset: {
        title: "Alle gegevens resetten",
        description:
          "Verwijder alle transacties, begunstigden en rekeningen definitief.",
        confirmTitle: "Weet je zeker dat je alle gegevens wilt resetten?",
        confirmDescription:
          "Dit kan niet ongedaan worden gemaakt. Alle transactie-, begunstigden- en rekeninggegevens van ALLE grootboeken worden definitief verwijderd.",
        confirmButton: "Gegevens resetten",
        done: "Alle gegevens van de app zijn gereset.",
        failed: "Resetten mislukt: {{message}}",
      },
      demo: {
        title: "Demogegevens genereren",
        description:
          "Genereer gevarieerde demotransacties. Bestaande gegevens worden eerst gewist.",
        button: "Gegevens genereren",
        confirmTitle: "Nieuwe demogegevens genereren?",
        confirmDescription:
          "Vervangt al je transacties door demogegevens. Dit kan niet ongedaan worden gemaakt.",
        confirmButton: "Genereren",
      },
      export: {
        description: "Volledige back-up van Vaulted Money (alle grootboeken)",
        descriptionEncrypted:
          "Volledige back-up van Vaulted Money (versleuteld)",
        backupSaved: "Back-up opgeslagen.",
        savedWithBills_one: "Back-up opgeslagen met {{count}} bijgevoegde bon.",
        savedWithBills_other:
          "Back-up opgeslagen met {{count}} bijgevoegde bonnen.",
        inDownloads: "Back-up staat bij de downloads van je browser: {{name}}",
        billsLeftOut_one:
          "{{count}} bijgevoegde bon staat nog niet op dit apparaat en zit dus niet in de back-up.",
        billsLeftOut_other:
          "{{count}} bijgevoegde bonnen staan nog niet op dit apparaat en zitten dus niet in de back-up.",
        failed: "Exporteren mislukt: {{message}}",
        encryptionFailed: "Versleutelen mislukt: {{message}}",
      },
      import: {
        done: "Gegevens succesvol geïmporteerd!",
        encryptedDone: "Versleutelde gegevens succesvol geïmporteerd!",
        failed: "Importeren mislukt",
      },
      encrypt: {
        title: "Back-up versleutelen",
        description:
          "Voer een wachtwoord in om je back-upbestand te versleutelen. Je hebt dit wachtwoord nodig om je gegevens te herstellen.",
        confirm: "Versleutelen en downloaden",
      },
      decrypt: {
        title: "Back-up ontsleutelen",
        description: "Dit bestand is versleuteld. Voer het wachtwoord in.",
        confirm: "Ontsleutelen en importeren",
      },
    },
  },
  ta: {
    dataManagement: {
      title: "தரவு",
      subtitle:
        "உங்கள் தரவை ஏற்றுமதி செய்யவும், இறக்குமதி செய்யவும், காப்புப் பிரதிகளைத் திட்டமிடவும்.",
      manual: {
        title: "கைமுறை காப்புப் பிரதி & மீட்டமை",
        description:
          "உங்கள் தரவை உடனடியாக உள்ளூர் கோப்பாக ஏற்றுமதி செய்யவும் அல்லது முந்தைய காப்புப் பிரதியிலிருந்து மீட்டமைக்கவும்.",
        importantTitle: "முக்கியம்",
        importantBody:
          "உலாவித் தரவை அழித்தால் உங்கள் பதிவுகள் நீங்கிவிடும். தவறாமல் காப்புப்பிரதிகளை ஏற்றுமதி செய்யவும்.",
        exportBackup: "காப்புப் பிரதி ஏற்றுமதி",
        exportEncrypted: "குறியாக்கத்துடன் ஏற்றுமதி",
        importBackup: "காப்புப் பிரதி இறக்குமதி",
      },
      reset: {
        title: "எல்லா தரவையும் மீட்டமை",
        description:
          "அனைத்துப் பரிவர்த்தனை, பெறுநர், கணக்குப் பதிவுகளையும் நிரந்தரமாக நீக்கு.",
        confirmTitle: "எல்லா தரவையும் மீட்டமைக்க விரும்புகிறீர்களா?",
        confirmDescription:
          "இந்தச் செயலைத் திரும்பப் பெற முடியாது. அனைத்துப் பேரேடுகளின் பரிவர்த்தனை, பெறுநர், கணக்குத் தரவு நிரந்தரமாக நீக்கப்படும்.",
        confirmButton: "தரவை மீட்டமை",
        done: "பயன்பாட்டின் எல்லா தரவும் மீட்டமைக்கப்பட்டது.",
        failed: "மீட்டமைப்பு தோல்வியடைந்தது: {{message}}",
      },
      demo: {
        title: "டெமோ தரவை உருவாக்கு",
        description:
          "பல்வேறு டெமோ பரிவர்த்தனைகளை உருவாக்கு. இது முதலில் இருக்கும் தரவை அழிக்கும்.",
        button: "தரவை உருவாக்கு",
        confirmTitle: "புதிய டெமோ தரவை உருவாக்கவா?",
        confirmDescription:
          "உங்கள் எல்லாப் பரிவர்த்தனைகளையும் டெமோ தரவால் மாற்றுகிறது. இதைச் செயல்தவிர்க்க முடியாது.",
        confirmButton: "உருவாக்கு",
      },
      export: {
        description: "Vaulted Money முழு காப்புப் பிரதி (அனைத்துப் பேரேடுகள்)",
        descriptionEncrypted: "Vaulted Money முழு காப்புப் பிரதி (குறியாக்கம்)",
        backupSaved: "காப்புப் பிரதி சேமிக்கப்பட்டது.",
        savedWithBills_one:
          "{{count}} இணைக்கப்பட்ட பில்லுடன் காப்புப் பிரதி சேமிக்கப்பட்டது.",
        savedWithBills_other:
          "{{count}} இணைக்கப்பட்ட பில்களுடன் காப்புப் பிரதி சேமிக்கப்பட்டது.",
        inDownloads:
          "காப்புப் பிரதி உங்கள் உலாவியின் பதிவிறக்கங்களுக்கு அனுப்பப்பட்டது: {{name}}",
        billsLeftOut_one:
          "{{count}} இணைக்கப்பட்ட பில் இன்னும் இந்தச் சாதனத்தில் இல்லை, எனவே அது காப்புப் பிரதியில் இல்லை.",
        billsLeftOut_other:
          "{{count}} இணைக்கப்பட்ட பில்கள் இன்னும் இந்தச் சாதனத்தில் இல்லை, எனவே அவை காப்புப் பிரதியில் இல்லை.",
        failed: "ஏற்றுமதி தோல்வியடைந்தது: {{message}}",
        encryptionFailed: "குறியாக்கம் தோல்வியடைந்தது: {{message}}",
      },
      import: {
        done: "தரவு வெற்றிகரமாக இறக்குமதி செய்யப்பட்டது!",
        encryptedDone: "குறியாக்கத் தரவு வெற்றிகரமாக இறக்குமதி செய்யப்பட்டது!",
        failed: "இறக்குமதி தோல்வியடைந்தது",
      },
      encrypt: {
        title: "காப்புப் பிரதியை குறியாக்கு",
        description:
          "உங்கள் காப்புப் பிரதிக் கோப்பை குறியாக்க கடவுச்சொல்லை உள்ளிடவும். தரவை மீட்டமைக்க இந்தக் கடவுச்சொல் தேவை.",
        confirm: "குறியாக்கி பதிவிறக்கு",
      },
      decrypt: {
        title: "காப்புப் பிரதியை மறைநீக்கு",
        description: "இந்தக் கோப்பு குறியாக்கப்பட்டது. கடவுச்சொல்லை உள்ளிடவும்.",
        confirm: "மறைநீக்கி இறக்குமதி செய்",
      },
    },
  },
};
