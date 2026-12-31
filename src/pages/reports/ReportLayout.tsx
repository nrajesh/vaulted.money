import * as React from "react";

import { Capacitor } from "@capacitor/core";
import { useTranslation } from "react-i18next";
import { SearchFilterBar } from "@/components/filters/SearchFilterBar";
import ExportButtons from "@/components/reports/ExportButtons";
import { useTransactionFilters } from "@/hooks/transactions/useTransactionFilters";
import { useTransactionData } from "@/hooks/transactions/useTransactionData";
import { useTransactions } from "@/contexts/TransactionsContext";
import { showSuccess, showError } from "@/utils/toast";
import { useQuery } from "@tanstack/react-query";
import { useLedger } from "@/contexts/LedgerContext";
import { Switch } from "@/components/ui/switch";
import { Budget } from "@/types/dataProvider";
import { slugify } from "@/lib/utils";
import { useDataProvider } from "@/context/DataProviderContext";
import { format } from "date-fns";
import { saveFile } from "@/utils/backupUtils";
import { sanitizeCSVField } from "@/utils/csvUtils";

import { Transaction } from "@/types/dataProvider";
import { Payee } from "@/components/dialogs/AddEditPayeeDialog";

/** Whether reports count closed accounts too; a choice for this device. */
const INCLUDE_CLOSED_KEY = "reports_include_closed_accounts";

interface ReportLayoutProps {
  /** Names the PDF and CSV exports, so it stays plain text. */
  title: string;
  /** Which Reports menu entry this page is; its label becomes the heading. */
  variant: "simple" | "detailed";
  description: React.ReactNode;
  children: (props: {
    historicalFilteredTransactions: Transaction[];
    combinedFilteredTransactions: Transaction[];
    futureFilteredTransactions: Transaction[];
    allTransactions: Transaction[];
    accounts: Payee[];
    budgets: Budget[];
  }) => React.ReactNode;
}

const ReportLayout: React.FC<ReportLayoutProps> = ({
  title,
  variant,
  description,
  children,
}) => {
  const { t } = useTranslation();
  // The heading is the menu's own wording ("Reports: Simple"), the same text the
  // browser tab uses, so the menu, the tab and the page never name it differently.
  const heading = t("a11y.pageTitle.sectionPage", {
    section: t("nav.items.reports", { defaultValue: "Reports" }),
    page:
      variant === "simple"
        ? t("nav.items.reportsSimple", { defaultValue: "Simple" })
        : t("nav.items.reportsDetailed", { defaultValue: "Detailed" }),
    defaultValue: "{{section}}: {{page}}",
  });
  const {
    accounts,
    vendors,
    categories,
    transactions: everyTransaction,
  } = useTransactions();
  const { activeLedger } = useLedger();

  const availableAccountOptions = React.useMemo(
    () =>
      accounts.map((acc) => ({
        value: slugify(acc.name),
        label: acc.name,
      })),
    [accounts],
  );

  const availableVendorOptions = React.useMemo(
    () => vendors.map((v) => ({ value: slugify(v.name), label: v.name })),
    [vendors],
  );

  const availableCategoryOptions = React.useMemo(
    () => categories.map((c) => ({ value: slugify(c.name), label: c.name })),
    [categories],
  );

  const accountNameMap = React.useMemo(() => {
    const map = new Map<string, string>();
    accounts.forEach((acc) => {
      map.set(slugify(acc.name), acc.name);
    });
    return map;
  }, [accounts]);

  const filterProps = useTransactionFilters();

  const [includeClosed, setIncludeClosed] = React.useState(
    () => localStorage.getItem(INCLUDE_CLOSED_KEY) === "true",
  );
  const hasClosedAccounts = accounts.some((a) => a.closed);
  // Closed accounts stay out unless asked for, here or by name in the filter.
  const leftOut = React.useMemo(
    () =>
      new Set(
        includeClosed
          ? []
          : accounts
              .filter(
                (a) =>
                  a.closed &&
                  !filterProps.selectedAccounts.includes(slugify(a.name)),
              )
              .map((a) => a.name),
      ),
    [accounts, includeClosed, filterProps.selectedAccounts],
  );
  const allTransactions = React.useMemo(
    () =>
      leftOut.size === 0
        ? everyTransaction
        : everyTransaction.filter((t) => !leftOut.has(t.account)),
    [everyTransaction, leftOut],
  );

  const effectiveAccounts = React.useMemo(
    () =>
      accounts.filter(
        (a) =>
          !leftOut.has(a.name) &&
          (filterProps.selectedAccounts.length === 0 ||
            filterProps.selectedAccounts.includes(slugify(a.name))),
      ),
    [accounts, leftOut, filterProps.selectedAccounts],
  );

  const dataProps = useTransactionData({
    ...filterProps,
    excludeTransfers: filterProps.excludeTransfers,
    availableAccountOptions,
    availableCategoryOptions,
    availableVendorOptions,
  });
  const dataProvider = useDataProvider();

  const { data: budgets = [] } = useQuery<Budget[], Error>({
    queryKey: ["budgets", activeLedger?.id],
    queryFn: async () => {
      if (!activeLedger?.id) return [];
      // Use data provider to fetch budgets. DataProvider returns budgets with category_name usually.
      // But getBudgetsWithSpending might be overkill if we just want basic list?
      // Actually, ReportLayout just wants the list to calculate things maybe.
      // Let's use getBudgetsWithSpending as it is the main getter we implemented.
      const budgets = await dataProvider.getBudgetsWithSpending(
        activeLedger.id,
      );
      return budgets;
    },
    enabled: !!activeLedger,
  });

  const {
    historicalFilteredTransactions,
    futureFilteredTransactions,
    combinedFilteredTransactions,
  } = React.useMemo(() => {
    const today = new Date();
    today.setHours(23, 59, 59, 999);

    // dataProps.filteredTransactions ALREADY contains projected transactions from useTransactionData hook
    // So we just need to split them by date.

    // 1. Historical (<= Today)
    const counted = dataProps.filteredTransactions.filter(
      (t) => !leftOut.has(t.account),
    );
    const historical = counted.filter((t) => new Date(t.date) <= today);

    // 2. Future (Actual + Projected > Today)
    const future = counted.filter((t) => new Date(t.date) > today);

    // 3. Combined (All)
    const combinedAll = [...counted].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    );

    return {
      historicalFilteredTransactions: historical,
      futureFilteredTransactions: future,
      combinedFilteredTransactions: combinedAll,
    };
  }, [dataProps.filteredTransactions, leftOut]);

  const handlePdfExport = async () => {
    try {
      // Loaded on demand: these libraries are large and only needed to export.
      const [
        { default: jsPDF },
        { default: autoTable },
        { default: html2canvas },
      ] = await Promise.all([
        import("jspdf"),
        import("jspdf-autotable"),
        import("html2canvas-pro"),
      ]);
      const doc = new jsPDF({ orientation: "p", unit: "mm", format: "a4" });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      let yPos = 20;

      // --- Helper: Check Page Break ---
      const checkPageBreak = (heightNeeded: number) => {
        if (yPos + heightNeeded > pageHeight - 10) {
          doc.addPage();
          yPos = 20;
          return true;
        }
        return false;
      };

      // --- 1. Header & Title ---
      doc.setFontSize(18);
      doc.text(heading, 14, yPos);
      yPos += 10;

      // --- 2. Filter Summary ---
      doc.setFontSize(10);
      doc.setTextColor(100);

      const dateText =
        filterProps.dateRange?.from && filterProps.dateRange?.to
          ? `${format(filterProps.dateRange.from, "MMM d, yyyy")} - ${format(filterProps.dateRange.to, "MMM d, yyyy")}`
          : "All Dates";

      const accountText =
        filterProps.selectedAccounts.length > 0
          ? `Accounts: ${filterProps.selectedAccounts.map((slug) => accountNameMap.get(slug) || slug).join(", ")}`
          : "All Accounts";

      // Wrap text for accounts if too long
      const splitAccountText = doc.splitTextToSize(accountText, pageWidth - 28);

      doc.text(`Date Range: ${dateText}`, 14, yPos);
      yPos += 5;
      doc.text(splitAccountText, 14, yPos);
      yPos += splitAccountText.length * 5 + 5;

      doc.setDrawColor(200);
      doc.line(14, yPos, pageWidth - 14, yPos);
      yPos += 10;
      doc.setTextColor(0);

      // --- 3. Content Processing ---
      const reportContent = document.getElementById("report-content");
      if (!reportContent) {
        showError("Could not find report content to export.");
        return;
      }

      // We treat direct children of report-content as "Report Sections" (e.g., Cards)
      const sections = Array.from(reportContent.children) as HTMLElement[];

      if (sections.length === 0) {
        showError("No content found to export.");
        return;
      }

      showSuccess("Generating PDF... This may take a moment.");

      for (const section of sections) {
        // Determine strategy: Table (Data) vs Visual (Canvas/Charts/Summary)
        // Heuristic: If it has charts (recharts) OR no tables, capture as image.
        // If it has tables and no charts, use autoTable.

        const hasCharts =
          section.querySelector(".recharts-wrapper") ||
          section.querySelector("canvas");
        const tables = Array.from(section.querySelectorAll("table"));
        const hasTables = tables.length > 0;

        // If it's a visual section (charts) or a summary card without tables
        if (hasCharts || !hasTables) {
          // Capture as Image
          // Temporarily hide scrollbars or overflow if needed, usually html2canvas handles visible parts.
          // We might need to ensure background color is white.

          try {
            const canvas = await html2canvas(section, {
              scale: 2, // Retrolution
              useCORS: true,
              logging: false,
              backgroundColor: "#ffffff", // Ensure white background for dark mode compatibility if needed, or transparent
            });

            const imgData = canvas.toDataURL("image/png");
            const imgWidth = pageWidth - 28; // 14mm margin each side
            const imgHeight = (canvas.height * imgWidth) / canvas.width;

            checkPageBreak(imgHeight);

            doc.addImage(imgData, "PNG", 14, yPos, imgWidth, imgHeight);
            yPos += imgHeight + 10;
          } catch (e) {
            console.error("Image capture failed for section", e);
            doc.setFontSize(10);
            doc.setTextColor(255, 0, 0);
            doc.text("[Visual Content Not Captured]", 14, yPos);
            yPos += 10;
            doc.setTextColor(0);
          }
        } else if (hasTables) {
          // Render Title if found (e.g. Card Title)
          const titleEl =
            section.querySelector("h3") ||
            section.querySelector(".card-title") ||
            section.querySelector('div[class*="font-semibold"]'); // approximate selector
          if (titleEl) {
            const titleText = titleEl.textContent?.trim() || "";
            if (titleText) {
              checkPageBreak(15);
              doc.setFontSize(12);
              doc.setFont("helvetica", "bold");
              doc.text(titleText, 14, yPos);
              yPos += 8;
              doc.setFont("helvetica", "normal");
            }
          }

          // Use AutoTable for each table in this section
          for (const table of tables) {
            // Check if table has a specific predecessor title (like "Income" vs "Expenses")
            // heuristic: find closest previous sibling header inside the section?
            // For now, simple autoTable is huge improvement over nothing.

            autoTable(doc, {
              html: table,
              startY: yPos,
              theme: "grid",
              headStyles: { fillColor: "#16a34a" },
              margin: { left: 14, right: 14 },
              styles: { fontSize: 9 },
              didDrawPage: (data) => {
                // Resets yPos after new page
                if (data.cursor) {
                  yPos = data.cursor.y;
                }
              },
            });
            yPos =
              (doc as unknown as { lastAutoTable: { finalY: number } })
                .lastAutoTable.finalY + 10;
          }
        }
      }

      doc.save(`${title.replace(/\s+/g, "_")}_Report.pdf`);
      showSuccess("PDF export completed successfully.");
    } catch (error: unknown) {
      console.error("PDF Export failed:", error);
      showError(`PDF Export failed: ${(error as Error).message}`);
    }
  };

  const handleCsvExport = () => {
    if (combinedFilteredTransactions.length === 0) {
      showError("No transactions to export.");
      return;
    }

    const headers = [
      "Date",
      "Account",
      "Vendor",
      "Category",
      "Sub Category",
      "Amount",
      "Currency",
      "Remarks",
    ];

    // Text fields are neutralised against spreadsheet formulas (=, +, -, @)
    // before quoting; numbers such as -100 are left as data.
    const quoted = (value: string) =>
      `"${sanitizeCSVField(value).replace(/"/g, '""')}"`;
    const csvContent = [
      headers.join(","),
      ...combinedFilteredTransactions.map((t) =>
        [
          format(new Date(t.date), "yyyy-MM-dd"),
          quoted(accountNameMap.get(slugify(t.account)) || t.account),
          quoted(t.vendor),
          quoted(t.category),
          quoted(t.sub_category || ""),
          t.amount,
          t.currency,
          quoted(t.remarks || ""),
        ].join(","),
      ),
    ].join("\n");

    const BOM = "\uFEFF";
    const csvString = [BOM + csvContent].join("");
    const ledgerName = activeLedger ? slugify(activeLedger.name) : "report";
    const fileName = `${ledgerName}_${title.replace(/\s+/g, "_")}_Export.csv`;

    saveFile(fileName, csvString, "Vaulted Money Report Export").then(
      (success) => {
        if (success) {
          showSuccess("CSV export completed successfully.");
        }
      },
    );
  };

  return (
    <div className="space-y-6 p-3 sm:p-6 rounded-xl min-h-[calc(100vh-100px)] transition duration-500 bg-slate-50 dark:bg-gradient-to-br dark:from-gray-900 dark:via-slate-900 dark:to-black">
      <div className="app-page-header app-page-header-row sm:items-center">
        <div>
          <h1 className="app-gradient-title app-page-title">{heading}</h1>
          {description && <div className="app-page-about">{description}</div>}
        </div>
        {!Capacitor.isNativePlatform() && (
          <ExportButtons
            onPdfExport={handlePdfExport}
            onCsvExport={handleCsvExport}
          />
        )}
      </div>

      <div>
        <SearchFilterBar />
        {hasClosedAccounts && (
          <div className="mt-3 flex min-w-0 items-center gap-2">
            <Switch
              id="include-closed-accounts"
              checked={includeClosed}
              onCheckedChange={(checked) => {
                setIncludeClosed(checked);
                localStorage.setItem(INCLUDE_CLOSED_KEY, String(checked));
              }}
            />
            <label
              htmlFor="include-closed-accounts"
              className="min-w-0 text-sm font-medium leading-none text-slate-700 dark:text-slate-300"
            >
              {t("accountLimits.includeClosed", {
                defaultValue: "Include closed accounts",
              })}
            </label>
          </div>
        )}
      </div>

      <div className="space-y-4" id="report-content">
        {children({
          historicalFilteredTransactions,
          combinedFilteredTransactions,
          futureFilteredTransactions,
          allTransactions,
          accounts: effectiveAccounts,
          budgets,
        })}
      </div>
    </div>
  );
};

export default ReportLayout;
