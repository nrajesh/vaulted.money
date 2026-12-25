import React from "react";
import {
  Download,
  History,
  Plus,
  Upload,
  RefreshCw,
  Sparkles,
  Tags,
  ScanLine,
  FileText,
  ArrowLeftRight,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { FeatureHint } from "@/components/help/FeatureHint";
import { useTranslation } from "react-i18next";
import {
  PageActionBar,
  type PageAction,
} from "@/components/layout/PageActionBar";

interface TransactionPageHeaderProps {
  onImportClick: () => void;
  /** Opens "Scan bills" (spec 036). */
  onScanBills?: () => void;
  /** Opens "Import bank statement" (PDF). */
  onImportStatement?: () => void;
  onExportClick: () => void;
  onDetectTransfers: () => void;
  /** Absent while no saved transfer looks wrong: the item is then hidden. */
  onCheckTransfers?: () => void;
  onAddTransaction: () => void;
  onCleanUpDuplicates: () => void;
  onShowHistory?: () => void;
  onBulkCategorize?: () => void;
  isBulkCategorizeEnabled?: boolean;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onFileChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}

export const TransactionPageHeader: React.FC<TransactionPageHeaderProps> = ({
  onImportClick,
  onScanBills,
  onImportStatement,
  onExportClick,
  onDetectTransfers,
  onCheckTransfers,
  onAddTransaction,
  onCleanUpDuplicates,
  onShowHistory,
  onBulkCategorize,
  isBulkCategorizeEnabled,
  fileInputRef,
  onFileChange,
}) => {
  const { t } = useTranslation();

  const secondary: PageAction[] = [
    {
      id: "detect-transfers",
      icon: RefreshCw,
      label: t("transactions.header.detectTransfers", {
        defaultValue: "Detect transfers",
      }),
      description: t("pageActions.descriptions.detectTransfers", {
        defaultValue: "Pair money moved between your own accounts",
      }),
      onSelect: onDetectTransfers,
    },
    ...(onCheckTransfers
      ? [
          {
            id: "check-transfers",
            icon: ArrowLeftRight,
            label: t("transactions.header.checkTransfers", {
              defaultValue: "Check older transfers",
            }),
            description: t("pageActions.descriptions.checkTransfers", {
              defaultValue: "Correct transfers that were saved wrongly",
            }),
            onSelect: onCheckTransfers,
          },
        ]
      : []),
    {
      id: "cleanup-duplicates",
      icon: Sparkles,
      label: t("transactions.header.cleanupDuplicates", {
        defaultValue: "Cleanup duplicates",
      }),
      description: t("pageActions.descriptions.cleanupDuplicates", {
        defaultValue: "Find and remove entries entered twice",
      }),
      onSelect: onCleanUpDuplicates,
    },
    ...(onBulkCategorize
      ? [
          {
            id: "categorize-missing",
            icon: Tags,
            label: t("transactions.header.categorizeMissing", {
              defaultValue: "Categorize missing",
            }),
            description: t("pageActions.descriptions.categorizeMissing", {
              defaultValue:
                "Let AI suggest categories (only payee, category and sub-category names are sent)",
            }),
            onSelect: onBulkCategorize,
            disabled: !isBulkCategorizeEnabled,
          },
        ]
      : []),
    ...(onShowHistory
      ? [
          {
            id: "change-history",
            icon: History,
            label: t("changeHistory.title", {
              defaultValue: "Change history",
            }),
            description: t("changeHistory.menuAbout", {
              defaultValue: "See and undo what bulk actions changed",
            }),
            onSelect: onShowHistory,
          },
        ]
      : []),
    ...(onScanBills
      ? [
          {
            id: "scan-bills",
            icon: ScanLine,
            label: t("billScan.batch.title", { defaultValue: "Scan bills" }),
            description: t("billScan.batch.menuAbout", {
              defaultValue: "Add several bills at once from photos or PDFs",
            }),
            onSelect: onScanBills,
            separatorBefore: true,
          },
        ]
      : []),
    {
      id: "import-csv",
      icon: Upload,
      label: t("transactions.header.importCsv", { defaultValue: "Import CSV" }),
      description: t("pageActions.descriptions.importBankCsv", {
        defaultValue: "Add a file exported from your bank",
      }),
      onSelect: onImportClick,
      separatorBefore: true,
    },
    ...(onImportStatement
      ? [
          {
            id: "import-statement",
            icon: FileText,
            label: t("statementImport.title", {
              defaultValue: "Import bank statement",
            }),
            description: t("statementImport.menuAbout", {
              defaultValue: "Add the transactions in a statement PDF",
            }),
            onSelect: onImportStatement,
          },
        ]
      : []),
    {
      id: "export-csv",
      icon: Download,
      label: t("transactions.header.exportCsv", { defaultValue: "Export CSV" }),
      description: t("pageActions.descriptions.exportView", {
        defaultValue: "Save what you see as a CSV file",
      }),
      onSelect: onExportClick,
    },
  ];

  return (
    <div className="app-page-header-row w-full min-w-0">
      <div className="min-w-0">
        <div className="flex items-center gap-1">
          <h1 className="app-gradient-title app-page-title">
            {t("transactions.header.title", { defaultValue: "Transactions" })}
          </h1>
          <FeatureHint id="transfers" />
        </div>
        <p className="app-page-about">
          {t("pages.transactions.subtitle", {
            defaultValue: "Every payment and deposit, easy to search.",
          })}
        </p>
      </div>
      <PageActionBar
        hidePrimaryOnPhone
        besideTitleOnPhone
        primary={{
          id: "add-transaction",
          icon: Plus,
          label: t("transactions.header.addTransaction", {
            defaultValue: "Add transaction",
          }),
          onSelect: onAddTransaction,
        }}
        secondary={secondary}
      >
        <Input
          type="file"
          ref={fileInputRef as React.Ref<HTMLInputElement>}
          onChange={onFileChange}
          accept=".csv"
          className="hidden"
        />
      </PageActionBar>
    </div>
  );
};
