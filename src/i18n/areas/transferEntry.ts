import type { AreaTranslations } from "./types";

/** The Transfer choice in Add and Edit transaction. Machine-written: ask a native speaker to review. */
export const transferEntry: AreaTranslations = {
  en: {
    categoryName: { noColon: "Names cannot contain a colon (:)." },
    dialogs: {
      addEditTransaction: {
        helper: {
          addedOnSave: "New, added when you save",
          atTodaysRate: "At today's rate: {{amount}}",
        },
        title: {
          addExpense: "Add expense",
          addIncome: "Add income",
          addTransfer: "Add transfer",
          editExpense: "Edit expense",
          editIncome: "Edit income",
          editTransfer: "Edit transfer",
        },
        actions: { saveShort: "Save" },
        tabs: { transfer: "Transfer" },
        fields: { fromAccount: "From account", toAccount: "To account" },
        errors: { chooseAccount: "Choose one of your accounts." },
        placeholders: { selectPayee: "Select a payee..." },
      },
    },
  },
  es: {
    categoryName: { noColon: "Los nombres no pueden contener dos puntos (:)." },
    dialogs: {
      addEditTransaction: {
        helper: {
          addedOnSave: "Nuevo, se añade al guardar",
          atTodaysRate: "Al cambio de hoy: {{amount}}",
        },
        title: {
          addExpense: "Añadir gasto",
          addIncome: "Añadir ingreso",
          addTransfer: "Añadir transferencia",
          editExpense: "Editar gasto",
          editIncome: "Editar ingreso",
          editTransfer: "Editar transferencia",
        },
        actions: { saveShort: "Guardar" },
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
    categoryName: { noColon: "名称不能包含冒号 (:)。" },
    dialogs: {
      addEditTransaction: {
        helper: {
          addedOnSave: "新名称，保存时添加",
          atTodaysRate: "按今天的汇率：{{amount}}",
        },
        title: {
          addExpense: "添加支出",
          addIncome: "添加收入",
          addTransfer: "添加转账",
          editExpense: "编辑支出",
          editIncome: "编辑收入",
          editTransfer: "编辑转账",
        },
        actions: { saveShort: "保存" },
        tabs: { transfer: "转账" },
        fields: { fromAccount: "转出账户", toAccount: "转入账户" },
        errors: { chooseAccount: "请选择您的一个账户。" },
        placeholders: { selectPayee: "选择收款人..." },
      },
    },
  },
  nl: {
    categoryName: { noColon: "Namen mogen geen dubbele punt (:) bevatten." },
    dialogs: {
      addEditTransaction: {
        helper: {
          addedOnSave: "Nieuw, wordt toegevoegd bij opslaan",
          atTodaysRate: "Tegen de koers van vandaag: {{amount}}",
        },
        title: {
          addExpense: "Uitgave toevoegen",
          addIncome: "Inkomst toevoegen",
          addTransfer: "Overboeking toevoegen",
          editExpense: "Uitgave bewerken",
          editIncome: "Inkomst bewerken",
          editTransfer: "Overboeking bewerken",
        },
        actions: { saveShort: "Opslaan" },
        tabs: { transfer: "Overboeking" },
        fields: { fromAccount: "Van rekening", toAccount: "Naar rekening" },
        errors: { chooseAccount: "Kies een van uw rekeningen." },
        placeholders: { selectPayee: "Selecteer een begunstigde..." },
      },
    },
  },
  ta: {
    categoryName: { noColon: "பெயர்களில் முக்காற்புள்ளி (:) இருக்கக்கூடாது." },
    dialogs: {
      addEditTransaction: {
        helper: {
          addedOnSave: "புதியது, சேமிக்கும்போது சேர்க்கப்படும்",
          atTodaysRate: "இன்றைய மாற்று விகிதப்படி: {{amount}}",
        },
        title: {
          addExpense: "செலவைச் சேர்",
          addIncome: "வருமானத்தைச் சேர்",
          addTransfer: "பரிமாற்றத்தைச் சேர்",
          editExpense: "செலவைத் திருத்து",
          editIncome: "வருமானத்தைத் திருத்து",
          editTransfer: "பரிமாற்றத்தைத் திருத்து",
        },
        actions: { saveShort: "சேமி" },
        tabs: { transfer: "பரிமாற்றம்" },
        fields: { fromAccount: "அனுப்பும் கணக்கு", toAccount: "பெறும் கணக்கு" },
        errors: { chooseAccount: "உங்கள் கணக்குகளில் ஒன்றைத் தேர்ந்தெடுக்கவும்." },
        placeholders: { selectPayee: "பெறுநரைத் தேர்ந்தெடுக்கவும்..." },
      },
    },
  },
};
