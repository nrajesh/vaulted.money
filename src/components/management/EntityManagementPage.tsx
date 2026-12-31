import { cn } from "@/lib/utils";
import { useIsTouchScreen } from "@/hooks/use-mobile";
import * as React from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  PageActionBar,
  type PageAction,
} from "@/components/layout/PageActionBar";
import { Input } from "@/components/ui/input";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  Scale,
  Eraser,
  CopyMinus,
  Loader2,
  RotateCcw,
  Upload,
  Download,
  Trash2,
  X,
  Plus,
  ArrowUpDown,
  Check,
} from "lucide-react";
import LoadingOverlay from "@/components/feedback/LoadingOverlay";
import ConfirmationDialog from "@/components/dialogs/ConfirmationDialog";
import {
  EntityCardGrid,
  ColumnDefinition,
  type EntityListProps,
} from "./EntityCardGrid";

interface EntityManagementPageProps<T extends { id: string; name: string }> {
  title: string;
  subtitle?: React.ReactNode;
  entityName: string;
  entityNamePlural: string;
  data: T[];
  isLoading: boolean;
  columns: ColumnDefinition<T>[];
  AddEditDialogComponent?: React.FC<{
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    payee?: T | null;
  }>;
  isDeletable?: (item: T) => boolean;
  customEditHandler?: (item: T) => void;
  isEditing?: (id: string) => boolean;
  isUpdating?: boolean;
  // Management props are now explicit
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  currentPage: number;
  setCurrentPage: (page: number) => void;
  itemsPerPage: number;
  selectedRows: string[];
  isImporting: boolean;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  isLoadingMutation: boolean;
  handleAddClick: () => void;
  handleEditClick: (item: T) => void;
  handleDeleteClick: (item: T) => void;
  confirmDelete: () => void;
  handleBulkDeleteClick: () => void;
  handleSelectAll: (checked: boolean, currentItems: T[]) => void;
  handleRowSelect: (id: string, checked: boolean) => void;
  handleImportClick: () => void;
  handleFileChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  handleExportClick: (items: T[]) => void;
  isConfirmOpen: boolean;
  setIsConfirmOpen: (isOpen: boolean) => void;
  isDialogOpen: boolean;
  setIsDialogOpen: (isOpen: boolean) => void;
  selectedEntity: T | null;
  refetch?: () => void;
  extraActions?: React.ReactNode;
  /** More buttons for the selection bar, shown before Delete. */
  selectionActions?: React.ReactNode;
  /** Shown between the search box and the list. */
  aboveList?: React.ReactNode;
  /** More entries for the page's Actions menu. */
  pageActions?: PageAction[];
  cardActions?: React.ComponentProps<typeof EntityCardGrid<T>>["extraActions"];
  badge?: React.ComponentProps<typeof EntityCardGrid<T>>["badge"];
  status?: React.ComponentProps<typeof EntityCardGrid<T>>["status"];
  onReorder?: (id: string, targetId: string) => void;
  /** Optional ⓘ tip shown beside the page title. */
  titleHint?: React.ReactNode;
  customFilter?: (data: T[], searchTerm: string) => T[];
  /** Hint inside the search box; say what this page searches. */
  searchPlaceholder?: string;
  DeduplicationDialogComponent?: React.FC<{
    isOpen: boolean;
    onClose: () => void;
  }>;
  CleanupDialogComponent?: React.FC<{ isOpen: boolean; onClose: () => void }>;
  BalanceReconciliationDialogComponent?: React.FC<{
    isOpen: boolean;
    onClose: () => void;
  }>;
  groupBy?: EntityListProps<T>["groupBy"];
  /** Display text for a group heading; defaults to the raw value. */
  groupLabel?: (value: string) => string;
}

const EntityManagementPage = <T extends { id: string; name: string }>({
  title,
  subtitle,
  entityName,
  entityNamePlural,
  data,
  isLoading,
  columns,
  AddEditDialogComponent,
  isDeletable = () => true,
  customEditHandler,
  isEditing = () => false,
  isUpdating = false,
  // Destructure all management props
  searchTerm,
  setSearchTerm,
  currentPage,
  setCurrentPage,
  itemsPerPage,
  isDialogOpen,
  setIsDialogOpen,
  selectedEntity,
  isConfirmOpen,
  setIsConfirmOpen,
  selectedRows,
  isImporting,
  fileInputRef,
  isLoadingMutation,
  handleAddClick,
  handleEditClick,
  handleDeleteClick,
  confirmDelete,
  handleBulkDeleteClick,
  handleSelectAll,
  handleRowSelect,
  handleImportClick,
  handleFileChange,
  handleExportClick,
  refetch,
  extraActions,
  selectionActions,
  aboveList,
  cardActions,
  status,
  onReorder,
  pageActions = [],
  badge,
  titleHint,
  customFilter,
  searchPlaceholder,
  DeduplicationDialogComponent,
  CleanupDialogComponent,
  BalanceReconciliationDialogComponent,
  groupBy,
  groupLabel,
  uniformRows,
  disablePagination = false,
  TableComponent = EntityCardGrid,
}: EntityManagementPageProps<T> & {
  disablePagination?: boolean;
  uniformRows?: boolean;
  TableComponent?: React.ComponentType<EntityListProps<T>>;
}) => {
  const { t } = useTranslation();
  const [isDeduplicateOpen, setIsDeduplicateOpen] = React.useState(false);
  const [isCleanupOpen, setIsCleanupOpen] = React.useState(false);
  const [isBalanceReconcileOpen, setIsBalanceReconcileOpen] =
    React.useState(false);

  const filteredData = React.useMemo(() => {
    if (customFilter) {
      return customFilter(data, searchTerm);
    }
    return data.filter((item) =>
      item.name.toLowerCase().includes(searchTerm.toLowerCase()),
    );
  }, [data, searchTerm, customFilter]);

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);

  // If pagination is disabled, show all filtered data. Otherwise slice.
  const currentData = disablePagination
    ? filteredData
    : filteredData.slice(
        (currentPage - 1) * itemsPerPage,
        (currentPage - 1) * itemsPerPage + itemsPerPage,
      );

  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;

  const numSelected = selectedRows.length;
  // Under a finger the handles are easily caught while scrolling, so a touch
  // screen shows them only after Rearrange is tapped.
  const isTouchScreen = useIsTouchScreen();
  const [isArranging, setIsArranging] = React.useState(false);
  // Selecting ends it: the bar with Done gives way to the selection bar.
  if (isArranging && numSelected > 0) setIsArranging(false);
  const hasArrangeBar = !!onReorder && isTouchScreen && numSelected === 0;
  const clearSelection = () => {
    selectedRows.forEach((id) => handleRowSelect(id, false));
  };

  return (
    <div className="page-container">
      <LoadingOverlay
        isLoading={isLoading || isImporting || isLoadingMutation}
        message={
          isImporting
            ? t("management.status.importing", {
                name: entityNamePlural,
                defaultValue: "Importing {{name}}...",
              })
            : t("management.status.loading", {
                name: entityNamePlural,
                defaultValue: "Loading {{name}}...",
              })
        }
      />
      <div className="app-page-header app-page-header-row">
        <div>
          <div className="flex items-center gap-1">
            <h1 className="app-gradient-title app-page-title">{title}</h1>
            {titleHint}
          </div>
          {subtitle && <div className="app-page-about">{subtitle}</div>}
        </div>
        <PageActionBar
          besideTitleOnPhone
          primary={{
            id: "add",
            icon: Plus,
            label: t("management.actions.add", {
              name: entityName,
              defaultValue: "Add {{name}}",
            }),
            onSelect: handleAddClick,
          }}
          secondary={[
            ...(BalanceReconciliationDialogComponent
              ? [
                  {
                    id: "reconcile",
                    icon: Scale,
                    label: t("management.actions.reconcile", {
                      defaultValue: "Reconcile balance",
                    }),
                    description: t("pageActions.descriptions.reconcile", {
                      defaultValue: "Match the app's balance to your bank's",
                    }),
                    onSelect: () => setIsBalanceReconcileOpen(true),
                  },
                ]
              : []),
            ...(CleanupDialogComponent
              ? [
                  {
                    id: "cleanup",
                    icon: Eraser,
                    label: t("management.actions.cleanup", {
                      defaultValue: "Cleanup unused",
                    }),
                    description: t("pageActions.descriptions.cleanupUnused", {
                      defaultValue: "Remove ones no transaction uses",
                    }),
                    onSelect: () => setIsCleanupOpen(true),
                  },
                ]
              : []),
            ...(DeduplicationDialogComponent
              ? [
                  {
                    id: "dedupe",
                    icon: CopyMinus,
                    label: t("management.actions.dedupe", {
                      defaultValue: "De-duplicate",
                    }),
                    description: t("pageActions.descriptions.dedupe", {
                      defaultValue: "Merge entries that are the same thing",
                    }),
                    onSelect: () => setIsDeduplicateOpen(true),
                  },
                ]
              : []),
            ...pageActions,
            {
              id: "import-csv",
              icon: Upload,
              label: t("management.actions.importCsv", {
                defaultValue: "Import CSV",
              }),
              description: t("pageActions.descriptions.importList", {
                defaultValue: "Add many at once from a CSV file",
              }),
              onSelect: handleImportClick,
              busy: isImporting,
              separatorBefore: true,
            },
            {
              id: "export-csv",
              icon: Download,
              label: t("management.actions.exportCsv", {
                defaultValue: "Export CSV",
              }),
              description: t("pageActions.descriptions.exportList", {
                defaultValue: "Save this list as a CSV file",
              }),
              onSelect: () => handleExportClick(data),
            },
            {
              id: "refresh",
              icon: RotateCcw,
              label: t("management.actions.refresh", {
                defaultValue: "Refresh",
              }),
              description: t("pageActions.descriptions.refresh", {
                defaultValue: "Reload the list",
              }),
              onSelect: () => void refetch?.(),
              busy: isLoading,
              separatorBefore: true,
            },
          ]}
        >
          {extraActions}
        </PageActionBar>
      </div>
      <input
        type="file"
        ref={fileInputRef as React.Ref<HTMLInputElement>}
        onChange={handleFileChange}
        className="hidden"
        accept=".csv"
      />
      <div className="app-filter-panel">
        <Input
          aria-label={
            searchPlaceholder ??
            t("management.search.default", {
              defaultValue: "Search by name...",
            })
          }
          placeholder={
            searchPlaceholder ??
            t("management.search.default", {
              defaultValue: "Search by name...",
            })
          }
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full"
        />
      </div>
      {/* No outer card: the list is made of cards, and a card around them only
          costs width and a second border. */}
      <div className="space-y-4">
        <div className="space-y-4">
          {aboveList}
          <TableComponent
            data={currentData}
            extraActions={cardActions}
            onReorder={isTouchScreen && !isArranging ? undefined : onReorder}
            badge={badge}
            status={status}
            columns={columns}
            isLoading={isLoading}
            selectedRows={selectedRows}
            handleRowSelect={(id: string, checked: boolean) => {
              if (id.includes(",")) {
                handleSelectAll(checked, currentData);
              } else {
                handleRowSelect(id, checked);
              }
            }}
            handleEditClick={customEditHandler || handleEditClick}
            handleDeleteClick={handleDeleteClick}
            isDeletable={isDeletable}
            isEditing={isEditing}
            isUpdating={isUpdating}
            groupBy={groupBy}
            groupLabel={groupLabel}
            uniformRows={uniformRows}
          />
        </div>
        {/* Below the list, so that ticking a row never moves the rows. */}
        <div
          className={cn(
            "pager-dock space-y-2",
            disablePagination &&
              numSelected === 0 &&
              !hasArrangeBar &&
              "hidden",
          )}
        >
          <div
            className={`app-table-toolbar ${
              numSelected > 0
                ? "app-table-toolbar-active"
                : // Nothing to act on yet: an empty "0 selected" bar with a
                  // disabled button only takes space, at any screen size.
                  "app-table-toolbar-idle hidden"
            }`}
          >
            <div className="flex min-h-12 flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span aria-live="polite" className="px-1 text-sm font-medium">
                  {t("management.status.selected", {
                    count: numSelected,
                    defaultValue: "{{count}} selected",
                  })}
                </span>
                <div className="h-4 w-px bg-border" />
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={clearSelection}
                  disabled={numSelected === 0}
                  className="touch-target h-10 w-10 p-0 disabled:pointer-events-none disabled:opacity-45 sm:h-9 sm:w-auto sm:px-3"
                  title={t("management.actions.clearSelection", {
                    defaultValue: "Clear selection",
                  })}
                >
                  <X className="h-4 w-4" />
                  <span className="sr-only">
                    {t("management.actions.clearSelection", {
                      defaultValue: "Clear selection",
                    })}
                  </span>
                  <span className="hidden sm:inline sm:ml-1">
                    {t("management.actions.clear", { defaultValue: "Clear" })}
                  </span>
                </Button>
              </div>
              <div className="flex items-center gap-2">
                {selectionActions}
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={handleBulkDeleteClick}
                  disabled={numSelected === 0 || isLoadingMutation}
                  className="touch-target h-10 w-10 p-0 disabled:pointer-events-none disabled:border disabled:border-border disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100 sm:h-9 sm:w-auto sm:px-3"
                  title={t("management.actions.deleteSelected", {
                    defaultValue: "Delete selected",
                  })}
                >
                  {isLoadingMutation ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                  <span className="sr-only">
                    {t("management.actions.deleteSelected", {
                      defaultValue: "Delete selected",
                    })}
                  </span>
                  <span className="hidden sm:inline sm:ml-1">
                    {t("management.actions.delete", { defaultValue: "Delete" })}
                  </span>
                </Button>
              </div>
            </div>
          </div>
          {hasArrangeBar && (
            <div className="flex min-h-11 items-center gap-3 pr-16 md:pr-0">
              <Button
                variant={isArranging ? "default" : "outline"}
                className="h-11 shrink-0"
                onClick={() => setIsArranging(!isArranging)}
              >
                {isArranging ? <Check /> : <ArrowUpDown />}
                {isArranging
                  ? t("accounts.arrange.done", { defaultValue: "Done" })
                  : t("accounts.arrange.start", { defaultValue: "Rearrange" })}
              </Button>
              <p
                aria-live="polite"
                className="min-w-0 text-sm text-muted-foreground"
              >
                {isArranging &&
                  t("accounts.arrange.hint", {
                    defaultValue: "Drag the dots to move an account.",
                  })}
              </p>
            </div>
          )}
          {!disablePagination && (
            <div className="flex items-center justify-between gap-2 pr-16 md:pr-0">
              <div className="text-sm text-muted-foreground">
                {numSelected > 0
                  ? t("management.status.rowsSelected", {
                      selected: numSelected,
                      total: filteredData.length,
                      defaultValue:
                        "{{selected}} of {{total}} row(s) selected.",
                    })
                  : t("management.status.showing", {
                      from: startIndex + 1,
                      to: Math.min(endIndex, filteredData.length),
                      total: filteredData.length,
                      name: entityNamePlural,
                      defaultValue:
                        "Showing {{from}} to {{to}} of {{total}} {{name}}",
                    })}
              </div>
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      onClick={() => setCurrentPage(currentPage - 1)}
                      disabled={currentPage === 1}
                    />
                  </PaginationItem>
                  <PaginationItem>
                    <PaginationNext
                      onClick={() => setCurrentPage(currentPage + 1)}
                      disabled={currentPage === totalPages || totalPages === 0}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </div>
      </div>
      {AddEditDialogComponent && (
        <AddEditDialogComponent
          isOpen={isDialogOpen}
          onOpenChange={setIsDialogOpen}
          payee={selectedEntity} // Use generic selectedEntity
        />
      )}
      {DeduplicationDialogComponent && (
        <DeduplicationDialogComponent
          isOpen={isDeduplicateOpen}
          onClose={() => setIsDeduplicateOpen(false)}
        />
      )}
      {CleanupDialogComponent && (
        <CleanupDialogComponent
          isOpen={isCleanupOpen}
          onClose={() => setIsCleanupOpen(false)}
        />
      )}
      {BalanceReconciliationDialogComponent && (
        <BalanceReconciliationDialogComponent
          isOpen={isBalanceReconcileOpen}
          onClose={() => setIsBalanceReconcileOpen(false)}
        />
      )}
      <ConfirmationDialog
        isOpen={isConfirmOpen}
        onOpenChange={setIsConfirmOpen}
        onConfirm={confirmDelete}
        title={t("management.confirmDelete.title", {
          defaultValue: "Are you sure?",
        })}
        description={t("management.confirmDelete.description", {
          defaultValue:
            "This will permanently delete the selected item(s) and may affect related transactions. This action cannot be undone.",
        })}
        confirmText={t("management.actions.delete", { defaultValue: "Delete" })}
      />
    </div>
  );
};

export default EntityManagementPage;
