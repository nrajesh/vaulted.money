import type { AreaTranslations } from "./types";

/**
 * Change history of bulk actions, and the categorize messages added with it.
 * Machine-written for es, zh, nl and ta: ask a native speaker to review.
 */
export const changeHistory: AreaTranslations = {
  en: {
    transferStep: {
      intro:
        "Sort these out first, so transfers aren't given a spending category.",
      skip: "Continue without linking",
    },
    changeHistory: {
      compare: {
        open: "See what changed",
        title: "Changed since this copy",
        about:
          "Categories in {{ledger}} that differ from this copy, including your own later edits.",
        openLedger: "Open a ledger first.",
        none: "No category differences.",
      },
      title: "Change history",
      menuAbout: "See and undo what bulk actions changed",
      about:
        "What bulk actions changed. Kept on this device only, not in backups or sync.",
      empty:
        "No changes in this ledger yet. Categorizing, linking transfers, duplicate cleanup, imports and added missed payments show up here.",
      loadFailed: "Couldn't load the history.",
      back: "All changes",
      transactions: "Transactions: {{count}}",
      removed: "Removed: {{count}}",
      unanswered: "No answer for: {{payees}}",
      useSafetyCopy:
        "This can't be undone here. Use the safety copy made before it.",
      undoFailed: "Could not undo these changes. Please try again.",
      openSafetyCopies: "Open safety copies",
      generatedSchedules: "Suggested schedules",
      missedPayments: "Missed payments",
      generatedBudgets: "Suggested budgets",
      schedules: "Schedules: {{count}}",
      budgets: "Budgets: {{count}}",
      confirmGenerated:
        "Those you changed since then are left as they are. The rest are removed.",
      undoAll: "Undo all",
      undo: "Undo",
      undone: "Undone",
      undoResult: "Undone: {{undone}}. Skipped: {{skipped}}.",
      gone: "This transaction no longer exists.",
      confirmTitle: "Undo these changes?",
      confirmBody:
        "Transactions edited since then are left as they are. A linked pair is undone together.",
      confirm: "Undo changes",
      added: "Added",
      deleted: "Deleted",
      fromAi: "From AI",
      fromHistory: "From your history",
      showMore: "Show more",
      outcome: {
        changed: "Done",
        noChanges: "Nothing changed",
        cancelled: "Cancelled",
        failed: "Failed",
      },
      view: "View changes",
      linked: "Linked {{count}} transfer pairs.",
    },
    transactions: {
      toasts: {
        categorizationFailed: {
          historyApplied:
            "Categorized {{count}} transactions from your history.",
          retry: "Retry",
        },
      },
    },
  },
  es: {
    transferStep: {
      intro:
        "Revisa estas primero, para que las transferencias no reciban una categoría de gasto.",
      skip: "Continuar sin vincular",
    },
    changeHistory: {
      compare: {
        open: "Ver qué cambió",
        title: "Cambios desde esta copia",
        about:
          "Categorías de {{ledger}} distintas de esta copia, incluidas tus ediciones posteriores.",
        openLedger: "Abre primero un libro.",
        none: "No hay diferencias de categoría.",
      },
      title: "Historial de cambios",
      menuAbout: "Ver y deshacer lo que cambiaron las acciones masivas",
      about:
        "Lo que cambiaron las acciones masivas. Se guarda solo en este dispositivo, no en copias de seguridad ni en la sincronización.",
      empty:
        "Aún no hay cambios en este libro. Aquí aparecen la categorización, la vinculación de transferencias, la limpieza de duplicados, las importaciones y los pagos sin registrar que añadas.",
      loadFailed: "No se pudo cargar el historial.",
      back: "Todos los cambios",
      transactions: "Transacciones: {{count}}",
      removed: "Eliminadas: {{count}}",
      unanswered: "Sin respuesta para: {{payees}}",
      useSafetyCopy:
        "No se puede deshacer aquí. Usa la copia de seguridad creada antes.",
      undoFailed: "No se pudieron deshacer los cambios. Vuelve a intentarlo.",
      openSafetyCopies: "Abrir copias de seguridad",
      generatedSchedules: "Programaciones sugeridas",
      missedPayments: "Pagos sin registrar",
      generatedBudgets: "Presupuestos sugeridos",
      schedules: "Programaciones: {{count}}",
      budgets: "Presupuestos: {{count}}",
      confirmGenerated:
        "Los que hayas cambiado desde entonces se quedan. El resto se elimina.",
      undoAll: "Deshacer todo",
      undo: "Deshacer",
      undone: "Deshecho",
      undoResult: "Deshechas: {{undone}}. Omitidas: {{skipped}}.",
      gone: "Esta transacción ya no existe.",
      confirmTitle: "¿Deshacer estos cambios?",
      confirmBody:
        "Las transacciones editadas desde entonces no se tocan. Un par vinculado se deshace junto.",
      confirm: "Deshacer cambios",
      added: "Añadida",
      deleted: "Eliminada",
      fromAi: "De la IA",
      fromHistory: "De tu historial",
      showMore: "Mostrar más",
      outcome: {
        changed: "Hecho",
        noChanges: "Sin cambios",
        cancelled: "Cancelado",
        failed: "Error",
      },
      view: "Ver cambios",
      linked: "Se vincularon {{count}} pares de transferencias.",
    },
    transactions: {
      toasts: {
        categorizationFailed: {
          historyApplied:
            "Se categorizaron {{count}} transacciones a partir de tu historial.",
          retry: "Reintentar",
        },
      },
    },
  },
  zh: {
    transferStep: {
      intro: "请先处理这些，以免转账被归入支出类别。",
      skip: "不关联，继续",
    },
    changeHistory: {
      compare: {
        open: "查看更改内容",
        title: "自此副本以来的更改",
        about: "{{ledger}} 中与此副本不同的分类，包括您之后的手动编辑。",
        openLedger: "请先打开一个账本。",
        none: "分类没有差异。",
      },
      title: "更改历史",
      menuAbout: "查看并撤销批量操作所做的更改",
      about: "批量操作所做的更改。仅保存在本设备上，不包含在备份或同步中。",
      empty:
        "此账本还没有更改。补全分类、关联转账、清理重复项、导入以及补记的错过付款会显示在这里。",
      loadFailed: "无法加载历史记录。",
      back: "所有更改",
      transactions: "交易：{{count}}",
      removed: "已删除：{{count}}",
      unanswered: "未得到答复：{{payees}}",
      useSafetyCopy: "无法在此撤销。请使用操作前创建的安全副本。",
      undoFailed: "无法撤销这些更改。请重试。",
      openSafetyCopies: "打开安全副本",
      generatedSchedules: "建议的定期交易",
      missedPayments: "错过的付款",
      generatedBudgets: "建议的预算",
      schedules: "定期交易：{{count}}",
      budgets: "预算：{{count}}",
      confirmGenerated: "此后修改过的会保留，其余将删除。",
      undoAll: "全部撤销",
      undo: "撤销",
      undone: "已撤销",
      undoResult: "已撤销：{{undone}}。已跳过：{{skipped}}。",
      gone: "此交易已不存在。",
      confirmTitle: "撤销这些更改？",
      confirmBody: "此后编辑过的交易保持不变。关联的一对会一起撤销。",
      confirm: "撤销更改",
      added: "已添加",
      deleted: "已删除",
      fromAi: "来自 AI",
      fromHistory: "来自历史记录",
      showMore: "显示更多",
      outcome: {
        changed: "完成",
        noChanges: "无更改",
        cancelled: "已取消",
        failed: "失败",
      },
      view: "查看更改",
      linked: "已关联 {{count}} 对转账。",
    },
    transactions: {
      toasts: {
        categorizationFailed: {
          historyApplied: "已根据历史记录分类 {{count}} 笔交易。",
          retry: "重试",
        },
      },
    },
  },
  nl: {
    transferStep: {
      intro:
        "Regel deze eerst, zodat overboekingen geen uitgavencategorie krijgen.",
      skip: "Doorgaan zonder koppelen",
    },
    changeHistory: {
      compare: {
        open: "Bekijk wat is gewijzigd",
        title: "Gewijzigd sinds deze kopie",
        about:
          "Categorieën in {{ledger}} die afwijken van deze kopie, inclusief je latere bewerkingen.",
        openLedger: "Open eerst een grootboek.",
        none: "Geen verschillen in categorieën.",
      },
      title: "Wijzigingsgeschiedenis",
      menuAbout: "Bekijk en herstel wat bulkacties wijzigden",
      about:
        "Wat bulkacties hebben gewijzigd. Alleen op dit apparaat bewaard, niet in back-ups of synchronisatie.",
      empty:
        "Nog geen wijzigingen in dit grootboek. Categoriseren, overboekingen koppelen, duplicaten opruimen, imports en toegevoegde gemiste betalingen verschijnen hier.",
      loadFailed: "De geschiedenis kon niet worden geladen.",
      back: "Alle wijzigingen",
      transactions: "Transacties: {{count}}",
      removed: "Verwijderd: {{count}}",
      unanswered: "Geen antwoord voor: {{payees}}",
      useSafetyCopy:
        "Dit kan hier niet ongedaan worden gemaakt. Gebruik de veiligheidskopie van ervoor.",
      undoFailed: "Ongedaan maken is niet gelukt. Probeer het opnieuw.",
      openSafetyCopies: "Veiligheidskopieën openen",
      generatedSchedules: "Voorgestelde planningen",
      missedPayments: "Gemiste betalingen",
      generatedBudgets: "Voorgestelde budgetten",
      schedules: "Planningen: {{count}}",
      budgets: "Budgetten: {{count}}",
      confirmGenerated:
        "Wat je daarna hebt aangepast blijft staan. De rest wordt verwijderd.",
      undoAll: "Alles ongedaan maken",
      undo: "Ongedaan maken",
      undone: "Ongedaan gemaakt",
      undoResult: "Ongedaan gemaakt: {{undone}}. Overgeslagen: {{skipped}}.",
      gone: "Deze transactie bestaat niet meer.",
      confirmTitle: "Deze wijzigingen ongedaan maken?",
      confirmBody:
        "Sindsdien bewerkte transacties blijven zoals ze zijn. Een gekoppeld paar wordt samen hersteld.",
      confirm: "Wijzigingen ongedaan maken",
      added: "Toegevoegd",
      deleted: "Verwijderd",
      fromAi: "Van AI",
      fromHistory: "Uit je geschiedenis",
      showMore: "Meer tonen",
      outcome: {
        changed: "Klaar",
        noChanges: "Niets gewijzigd",
        cancelled: "Geannuleerd",
        failed: "Mislukt",
      },
      view: "Wijzigingen bekijken",
      linked: "{{count}} overboekingsparen gekoppeld.",
    },
    transactions: {
      toasts: {
        categorizationFailed: {
          historyApplied:
            "{{count}} transacties gecategoriseerd op basis van je geschiedenis.",
          retry: "Opnieuw proberen",
        },
      },
    },
  },
  ta: {
    transferStep: {
      intro:
        "பணப் பரிமாற்றங்களுக்குச் செலவு வகை கிடைக்காதபடி முதலில் இவற்றைச் சரிசெய்யுங்கள்.",
      skip: "இணைக்காமல் தொடர்",
    },
    changeHistory: {
      compare: {
        open: "என்ன மாறியது என்று பார்",
        title: "இந்த நகலுக்குப் பிறகு மாறியவை",
        about:
          "{{ledger}}-இல் இந்த நகலிலிருந்து வேறுபடும் வகைகள், உங்கள் பிந்தைய திருத்தங்கள் உட்பட.",
        openLedger: "முதலில் ஒரு பேரேட்டைத் திறக்கவும்.",
        none: "வகைகளில் வேறுபாடு இல்லை.",
      },
      title: "மாற்ற வரலாறு",
      menuAbout: "மொத்தச் செயல்கள் மாற்றியதைப் பார்த்து செயல்தவிர்",
      about:
        "மொத்தச் செயல்கள் மாற்றியவை. இந்தச் சாதனத்தில் மட்டுமே இருக்கும்; காப்புப்பிரதி அல்லது ஒத்திசைவில் சேராது.",
      empty:
        "இந்தக் கணக்கேட்டில் இன்னும் மாற்றங்கள் இல்லை. வகைப்படுத்தல், பரிமாற்ற இணைப்பு, நகல் நீக்கம், இறக்குமதிகள், சேர்த்த தவறிய கட்டணங்கள் இங்கே தோன்றும்.",
      loadFailed: "வரலாற்றை ஏற்ற முடியவில்லை.",
      back: "எல்லா மாற்றங்களும்",
      transactions: "பரிவர்த்தனைகள்: {{count}}",
      removed: "நீக்கப்பட்டவை: {{count}}",
      unanswered: "பதில் இல்லாதவை: {{payees}}",
      useSafetyCopy:
        "இதை இங்கே செயல்தவிர்க்க முடியாது. அதற்கு முன் எடுத்த பாதுகாப்பு நகலைப் பயன்படுத்துங்கள்.",
      undoFailed: "இந்த மாற்றங்களைச் செயல்தவிர்க்க முடியவில்லை. மீண்டும் முயலவும்.",
      openSafetyCopies: "பாதுகாப்பு நகல்களைத் திற",
      generatedSchedules: "பரிந்துரைத்த அட்டவணைகள்",
      missedPayments: "தவறிய கட்டணங்கள்",
      generatedBudgets: "பரிந்துரைத்த பட்ஜெட்டுகள்",
      schedules: "அட்டவணைகள்: {{count}}",
      budgets: "பட்ஜெட்டுகள்: {{count}}",
      confirmGenerated: "அதன்பின் நீங்கள் மாற்றியவை அப்படியே இருக்கும். மற்றவை நீக்கப்படும்.",
      undoAll: "அனைத்தையும் செயல்தவிர்",
      undo: "செயல்தவிர்",
      undone: "செயல்தவிர்க்கப்பட்டது",
      undoResult: "செயல்தவிர்த்தவை: {{undone}}. தவிர்த்தவை: {{skipped}}.",
      gone: "இந்தப் பரிவர்த்தனை இனி இல்லை.",
      confirmTitle: "இந்த மாற்றங்களைச் செயல்தவிர்க்கவா?",
      confirmBody:
        "அதன் பிறகு திருத்தப்பட்டவை அப்படியே இருக்கும். இணைந்த ஜோடி ஒன்றாகச் செயல்தவிர்க்கப்படும்.",
      confirm: "மாற்றங்களைச் செயல்தவிர்",
      added: "சேர்க்கப்பட்டது",
      deleted: "நீக்கப்பட்டது",
      fromAi: "AI-யிலிருந்து",
      fromHistory: "உங்கள் வரலாற்றிலிருந்து",
      showMore: "மேலும் காட்டு",
      outcome: {
        changed: "முடிந்தது",
        noChanges: "எதுவும் மாறவில்லை",
        cancelled: "ரத்து செய்யப்பட்டது",
        failed: "தோல்வி",
      },
      view: "மாற்றங்களைக் காண்க",
      linked: "{{count}} பரிமாற்ற இணைகள் இணைக்கப்பட்டன.",
    },
    transactions: {
      toasts: {
        categorizationFailed: {
          historyApplied:
            "உங்கள் வரலாற்றிலிருந்து {{count}} பரிவர்த்தனைகள் வகைப்படுத்தப்பட்டன.",
          retry: "மீண்டும் முயல்",
        },
      },
    },
  },
};
