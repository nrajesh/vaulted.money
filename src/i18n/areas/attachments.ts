import type { AreaTranslations } from "./types";

/**
 * Attached bills (spec 036): the clip on transactions, the viewer, the
 * attach field in the transaction dialog, the storage line on Your data and
 * the help card. Machine-written for es, zh, nl and ta: ask a native speaker
 * to review.
 */
export const attachments: AreaTranslations = {
  en: {
    attachments: {
      restoreNotFound_one: "{{count}} attached bill was not found.",
      restoreNotFound_other: "{{count}} attached bills were not found.",
      dropped: "Bill attached to {{name}}.",
      replaceConfirm: "Replace the bill on {{name}}?",
      removeConfirmShort: "Remove the bill? The transaction stays.",
      dropTip: "Tip: drop a file on a transaction to attach it.",
      storageNearlyFull:
        "Storage on this device is nearly full. Save a backup, and remove bills you no longer need.",
      pageLabel: "{{name}}, page {{page}} of {{count}}",
      view: "View attached bill",
      viewFor: "View attached bill: {{name}}",
      viewerTitle: "Bill: {{name}}",
      viewOnly: "View only. The bill is stored on this device.",
      loading: "Opening the bill…",
      notAvailable:
        "This file is not available. The transaction is not affected.",
      download: "Download",
      fieldLabel: "Bill",
      fieldInfoLabel: "About attaching a bill",
      fieldInfo:
        "A clip appears on the transaction. Tap it to view the bill. Deleting the transaction deletes the bill; duplicating it does not copy the bill.",
      fieldHelp:
        "A photo or PDF of the bill, up to 25 MB. Photos are made smaller; the copy stays on this device.",
      attach: "Attach file",
      preparing: "Preparing file…",
      replace: "Replace",
      remove: "Remove",
      removeConfirm: {
        title: "Remove the attached bill?",
        description:
          "The file is deleted from this device when you save. The transaction stays.",
      },
      errors: {
        saveFailed:
          "The transaction was saved, but the bill was not. There may be no space left on this device. Open the transaction to try again.",
        tooLarge: "This file is {{size}}. Files up to 25 MB can be attached.",
        unreadable:
          "This file could not be read. Attach a photo (JPEG, PNG, HEIC, WebP) or a PDF.",
      },
      storage_one: "Attached bills: {{count}} file, {{size}} on this device.",
      storage_other:
        "Attached bills: {{count}} files, {{size}} on this device.",
      storageInfoLabel: "About attached bills",
      storageInfo:
        "Bills are copies kept in the app on this device. Deleting a transaction deletes its bill. If you sync, its file leaves the sync folder after 30 days.",
    },
    helpDrawer: {
      guide: {
        attachments: {
          title: "Attached bills",
          summary:
            "Attach a photo or PDF of a bill to a transaction, or use Scan bill when adding one to read the date, total and payee on this device. Tap the clip on the row to view it.",
        },
      },
      cards: {
        attachBill: {
          title: "Keep the bill with it",
          body: "Open a transaction and use Attach file, or use Scan bill when adding one to read the date, total and payee.",
        },
      },
    },
  },
  es: {
    attachments: {
      restoreNotFound_one: "No se encontró {{count}} factura adjunta.",
      restoreNotFound_other: "No se encontraron {{count}} facturas adjuntas.",
      dropped: "Factura adjuntada a {{name}}.",
      replaceConfirm: "¿Reemplazar la factura de {{name}}?",
      removeConfirmShort: "¿Quitar la factura? La transacción se mantiene.",
      dropTip:
        "Consejo: suelta un archivo sobre una transacción para adjuntarlo.",
      storageNearlyFull:
        "El almacenamiento de este dispositivo está casi lleno. Guarda una copia de seguridad y quita las facturas que ya no necesites.",
      pageLabel: "{{name}}, página {{page}} de {{count}}",
      view: "Ver factura adjunta",
      viewFor: "Ver factura adjunta: {{name}}",
      viewerTitle: "Factura: {{name}}",
      viewOnly: "Solo lectura. La factura se guarda en este dispositivo.",
      loading: "Abriendo la factura…",
      notAvailable:
        "Este archivo no está disponible. La transacción no se ve afectada.",
      download: "Descargar",
      fieldLabel: "Factura",
      fieldInfoLabel: "Sobre adjuntar una factura",
      fieldInfo:
        "Aparece un clip en la transacción. Tócalo para ver la factura. Al eliminar la transacción se elimina la factura; al duplicarla no se copia la factura.",
      fieldHelp:
        "Una foto o un PDF de la factura, hasta 25 MB. Las fotos se reducen; la copia se queda en este dispositivo.",
      attach: "Adjuntar archivo",
      preparing: "Preparando archivo…",
      replace: "Reemplazar",
      remove: "Quitar",
      removeConfirm: {
        title: "¿Quitar la factura adjunta?",
        description:
          "El archivo se elimina de este dispositivo al guardar. La transacción se mantiene.",
      },
      errors: {
        saveFailed:
          "La transacción se guardó, pero la factura no. Puede que no quede espacio en este dispositivo. Abre la transacción para intentarlo de nuevo.",
        tooLarge:
          "Este archivo ocupa {{size}}. Se pueden adjuntar archivos de hasta 25 MB.",
        unreadable:
          "No se pudo leer este archivo. Adjunta una foto (JPEG, PNG, HEIC, WebP) o un PDF.",
      },
      storage_one:
        "Facturas adjuntas: {{count}} archivo, {{size}} en este dispositivo.",
      storage_other:
        "Facturas adjuntas: {{count}} archivos, {{size}} en este dispositivo.",
      storageInfoLabel: "Sobre las facturas adjuntas",
      storageInfo:
        "Las facturas son copias guardadas en la app en este dispositivo. Al eliminar una transacción se elimina su factura. Si sincronizas, su archivo se borra de la carpeta de sincronización a los 30 días.",
    },
    helpDrawer: {
      guide: {
        attachments: {
          title: "Facturas adjuntas",
          summary:
            "Adjunta una foto o un PDF de una factura a una transacción, o usa Escanear factura al añadir una para leer la fecha, el total y el beneficiario en este dispositivo. Toca el clip de la fila para verla.",
        },
      },
      cards: {
        attachBill: {
          title: "Guarda la factura con ella",
          body: "Abre una transacción y usa Adjuntar archivo, o usa Escanear factura al añadir una para leer la fecha, el total y el beneficiario.",
        },
      },
    },
  },
  nl: {
    attachments: {
      restoreNotFound_one: "{{count}} bijgevoegde bon is niet gevonden.",
      restoreNotFound_other: "{{count}} bijgevoegde bonnen zijn niet gevonden.",
      dropped: "Bon toegevoegd aan {{name}}.",
      replaceConfirm: "De bon bij {{name}} vervangen?",
      removeConfirmShort: "Bon verwijderen? De transactie blijft.",
      dropTip: "Tip: sleep een bestand op een transactie om het toe te voegen.",
      storageNearlyFull:
        "De opslag op dit apparaat is bijna vol. Maak een back-up en verwijder bonnen die je niet meer nodig hebt.",
      pageLabel: "{{name}}, pagina {{page}} van {{count}}",
      view: "Bijgevoegde bon bekijken",
      viewFor: "Bijgevoegde bon bekijken: {{name}}",
      viewerTitle: "Bon: {{name}}",
      viewOnly: "Alleen bekijken. De bon staat op dit apparaat.",
      loading: "Bon openen…",
      notAvailable:
        "Dit bestand is niet beschikbaar. De transactie blijft zoals ze is.",
      download: "Downloaden",
      fieldLabel: "Bon",
      fieldInfoLabel: "Over een bon bijvoegen",
      fieldInfo:
        "Er verschijnt een paperclip bij de transactie. Tik erop om de bon te bekijken. Een transactie verwijderen verwijdert de bon; dupliceren kopieert de bon niet.",
      fieldHelp:
        "Een foto of pdf van de bon, tot 25 MB. Foto's worden kleiner gemaakt; de kopie blijft op dit apparaat.",
      attach: "Bestand bijvoegen",
      preparing: "Bestand voorbereiden…",
      replace: "Vervangen",
      remove: "Verwijderen",
      removeConfirm: {
        title: "Bijgevoegde bon verwijderen?",
        description:
          "Het bestand wordt van dit apparaat verwijderd als je opslaat. De transactie blijft.",
      },
      errors: {
        saveFailed:
          "De transactie is opgeslagen, maar de bon niet. Mogelijk is er geen ruimte meer op dit apparaat. Open de transactie om het opnieuw te proberen.",
        tooLarge:
          "Dit bestand is {{size}}. Bestanden tot 25 MB kunnen worden bijgevoegd.",
        unreadable:
          "Dit bestand kon niet worden gelezen. Voeg een foto (JPEG, PNG, HEIC, WebP) of een pdf toe.",
      },
      storage_one:
        "Bijgevoegde bonnen: {{count}} bestand, {{size}} op dit apparaat.",
      storage_other:
        "Bijgevoegde bonnen: {{count}} bestanden, {{size}} op dit apparaat.",
      storageInfoLabel: "Over bijgevoegde bonnen",
      storageInfo:
        "Bonnen zijn kopieën die de app op dit apparaat bewaart. Een transactie verwijderen verwijdert ook de bon. Als je synchroniseert, gaat het bestand na 30 dagen uit de synchronisatiemap.",
    },
    helpDrawer: {
      guide: {
        attachments: {
          title: "Bijgevoegde bonnen",
          summary:
            "Voeg een foto of pdf van een bon toe aan een transactie, of kies Bon scannen bij het toevoegen om de datum, het totaal en de begunstigde op dit apparaat te lezen. Tik op de paperclip in de rij om hem te bekijken.",
        },
      },
      cards: {
        attachBill: {
          title: "Bewaar de bon erbij",
          body: "Open een transactie en kies Bestand bijvoegen, of kies Bon scannen bij het toevoegen om de datum, het totaal en de begunstigde te lezen.",
        },
      },
    },
  },
  zh: {
    attachments: {
      restoreNotFound_other: "有 {{count}} 张附加的账单未找到。",
      dropped: "已将账单附加到 {{name}}。",
      replaceConfirm: "替换 {{name}} 的账单？",
      removeConfirmShort: "移除账单？交易会保留。",
      dropTip: "提示：把文件拖到交易上即可附加。",
      storageNearlyFull:
        "此设备的存储空间快满了。请保存备份，并移除不再需要的账单。",
      pageLabel: "{{name}}，第 {{page}} 页，共 {{count}} 页",
      view: "查看附加的账单",
      viewFor: "查看附加的账单：{{name}}",
      viewerTitle: "账单：{{name}}",
      viewOnly: "仅供查看。账单保存在此设备上。",
      loading: "正在打开账单…",
      notAvailable: "此文件不可用。交易不受影响。",
      download: "下载",
      fieldLabel: "账单",
      fieldInfoLabel: "关于附加账单",
      fieldInfo:
        "交易上会显示回形针。点按即可查看账单。删除交易会同时删除账单；复制交易不会复制账单。",
      fieldHelp:
        "账单的照片或 PDF，最大 25 MB。照片会被缩小；副本保存在此设备上。",
      attach: "附加文件",
      preparing: "正在准备文件…",
      replace: "替换",
      remove: "移除",
      removeConfirm: {
        title: "移除附加的账单？",
        description: "保存时会从此设备删除该文件。交易会保留。",
      },
      errors: {
        saveFailed:
          "交易已保存，但账单未保存。此设备可能没有剩余空间。请打开该交易后重试。",
        tooLarge: "此文件大小为 {{size}}。最多可附加 25 MB 的文件。",
        unreadable:
          "无法读取此文件。请附加照片（JPEG、PNG、HEIC、WebP）或 PDF。",
      },
      storage_other: "附加的账单：{{count}} 个文件，此设备上占用 {{size}}。",
      storageInfoLabel: "关于附加的账单",
      storageInfo:
        "账单是保存在此设备上应用内的副本。删除交易会同时删除其账单。如果使用同步，其文件会在 30 天后从同步文件夹中删除。",
    },
    helpDrawer: {
      guide: {
        attachments: {
          title: "附加的账单",
          summary:
            "为交易附加账单的照片或 PDF，或在添加交易时使用“扫描账单”在本设备上读取日期、总额和收款方。点按该行的回形针即可查看。",
        },
      },
      cards: {
        attachBill: {
          title: "把账单和交易放在一起",
          body: "打开一笔交易并使用“附加文件”，或在添加交易时使用“扫描账单”读取日期、总额和收款方。",
        },
      },
    },
  },
  ta: {
    attachments: {
      restoreNotFound_one: "{{count}} இணைத்த பில் கிடைக்கவில்லை.",
      restoreNotFound_other: "{{count}} இணைத்த பில்கள் கிடைக்கவில்லை.",
      dropped: "{{name}} உடன் பில் இணைக்கப்பட்டது.",
      replaceConfirm: "{{name}} இன் பில்லை மாற்றவா?",
      removeConfirmShort: "பில்லை நீக்கவா? பரிவர்த்தனை அப்படியே இருக்கும்.",
      dropTip: "குறிப்பு: இணைக்க ஒரு கோப்பைப் பரிவர்த்தனையின் மீது விடுங்கள்.",
      storageNearlyFull:
        "இந்தச் சாதனத்தின் சேமிப்பிடம் கிட்டத்தட்ட நிரம்பிவிட்டது. காப்புப்பிரதியைச் சேமித்து, இனி தேவையில்லாத பில்களை நீக்கவும்.",
      pageLabel: "{{name}}, பக்கம் {{page}} / {{count}}",
      view: "இணைத்த பில்லைப் பார்க்க",
      viewFor: "இணைத்த பில்லைப் பார்க்க: {{name}}",
      viewerTitle: "பில்: {{name}}",
      viewOnly: "பார்வைக்கு மட்டும். பில் இந்தச் சாதனத்தில் சேமிக்கப்பட்டுள்ளது.",
      loading: "பில்லைத் திறக்கிறது…",
      notAvailable: "இந்தக் கோப்பு கிடைக்கவில்லை. பரிவர்த்தனைக்கு எந்தப் பாதிப்பும் இல்லை.",
      download: "பதிவிறக்கு",
      fieldLabel: "பில்",
      fieldInfoLabel: "பில்லை இணைப்பது பற்றி",
      fieldInfo:
        "பரிவர்த்தனையில் ஒரு கிளிப் தோன்றும். பில்லைப் பார்க்க அதைத் தட்டவும். பரிவர்த்தனையை நீக்கினால் பில்லும் நீங்கும்; நகலெடுத்தால் பில் நகலாகாது.",
      fieldHelp:
        "பில்லின் புகைப்படம் அல்லது PDF, 25 MB வரை. புகைப்படங்கள் சிறிதாக்கப்படும்; நகல் இந்தச் சாதனத்திலேயே இருக்கும்.",
      attach: "கோப்பை இணை",
      preparing: "கோப்பைத் தயார் செய்கிறது…",
      replace: "மாற்று",
      remove: "நீக்கு",
      removeConfirm: {
        title: "இணைத்த பில்லை நீக்கவா?",
        description:
          "சேமிக்கும்போது கோப்பு இந்தச் சாதனத்திலிருந்து நீக்கப்படும். பரிவர்த்தனை அப்படியே இருக்கும்.",
      },
      errors: {
        saveFailed:
          "பரிவர்த்தனை சேமிக்கப்பட்டது, ஆனால் பில் சேமிக்கப்படவில்லை. இந்தச் சாதனத்தில் இடம் இல்லாமல் இருக்கலாம். மீண்டும் முயல பரிவர்த்தனையைத் திறக்கவும்.",
        tooLarge:
          "இந்தக் கோப்பின் அளவு {{size}}. 25 MB வரையிலான கோப்புகளை இணைக்கலாம்.",
        unreadable:
          "இந்தக் கோப்பைப் படிக்க முடியவில்லை. புகைப்படம் (JPEG, PNG, HEIC, WebP) அல்லது PDF-ஐ இணைக்கவும்.",
      },
      storage_one: "இணைத்த பில்கள்: {{count}} கோப்பு, இந்தச் சாதனத்தில் {{size}}.",
      storage_other: "இணைத்த பில்கள்: {{count}} கோப்புகள், இந்தச் சாதனத்தில் {{size}}.",
      storageInfoLabel: "இணைத்த பில்கள் பற்றி",
      storageInfo:
        "பில்கள் இந்தச் சாதனத்தில் ஆப்பிற்குள் வைக்கப்படும் நகல்கள். பரிவர்த்தனையை நீக்கினால் அதன் பில்லும் நீங்கும். ஒத்திசைத்தால், அதன் கோப்பு 30 நாட்களுக்குப் பின் ஒத்திசைவுக் கோப்புறையிலிருந்து நீங்கும்.",
    },
    helpDrawer: {
      guide: {
        attachments: {
          title: "இணைத்த பில்கள்",
          summary:
            "ஒரு பரிவர்த்தனையுடன் பில்லின் புகைப்படம் அல்லது PDF-ஐ இணைக்கவும், அல்லது சேர்க்கும்போது தேதி, மொத்தம், பெறுநரை இந்தச் சாதனத்திலேயே படிக்க 'பில்லை ஸ்கேன் செய்' என்பதைப் பயன்படுத்தவும். பார்க்க வரிசையில் உள்ள கிளிப்பைத் தட்டவும்.",
        },
      },
      cards: {
        attachBill: {
          title: "பில்லை அதனுடன் வைத்திருங்கள்",
          body: "ஒரு பரிவர்த்தனையைத் திறந்து 'கோப்பை இணை' என்பதைப் பயன்படுத்தவும், அல்லது சேர்க்கும்போது தேதி, மொத்தம், பெறுநரைப் படிக்க 'பில்லை ஸ்கேன் செய்' என்பதைப் பயன்படுத்தவும்.",
        },
      },
    },
  },
};
