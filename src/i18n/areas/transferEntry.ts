import type { AreaTranslations } from "./types";

/** The Transfer choice in Add and Edit transaction. Machine-written: ask a native speaker to review. */
export const transferEntry: AreaTranslations = {
  en: {
    dialogs: {
      addEditTransaction: {
        tabs: { transfer: "Transfer" },
        fields: { fromAccount: "From account", toAccount: "To account" },
        errors: { chooseAccount: "Choose one of your accounts." },
        placeholders: { selectPayee: "Select a payee..." },
      },
    },
  },
  es: {
    dialogs: {
      addEditTransaction: {
        tabs: { transfer: "Transferencia" },
        fields: {
          fromAccount: "Cuenta de origen",
          toAccount: "Cuenta de destino",
        },
        errors: { chooseAccount: "Elija una de sus cuentas." },
        placeholders: { selectPayee: "Seleccione un beneficiario..." },
      },
    },
  },
  zh: {
    dialogs: {
      addEditTransaction: {
        tabs: { transfer: "转账" },
        fields: { fromAccount: "转出账户", toAccount: "转入账户" },
        errors: { chooseAccount: "请选择您的一个账户。" },
        placeholders: { selectPayee: "选择收款人..." },
      },
    },
  },
  nl: {
    dialogs: {
      addEditTransaction: {
        tabs: { transfer: "Overboeking" },
        fields: { fromAccount: "Van rekening", toAccount: "Naar rekening" },
        errors: { chooseAccount: "Kies een van uw rekeningen." },
        placeholders: { selectPayee: "Selecteer een begunstigde..." },
      },
    },
  },
  ta: {
    dialogs: {
      addEditTransaction: {
        tabs: { transfer: "பரிமாற்றம்" },
        fields: { fromAccount: "அனுப்பும் கணக்கு", toAccount: "பெறும் கணக்கு" },
        errors: { chooseAccount: "உங்கள் கணக்குகளில் ஒன்றைத் தேர்ந்தெடுக்கவும்." },
        placeholders: { selectPayee: "பெறுநரைத் தேர்ந்தெடுக்கவும்..." },
      },
    },
  },
};
