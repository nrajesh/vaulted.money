import { assertCategoryName } from "@/utils/categoryPath";
import * as React from "react";
import { useTranslation } from "react-i18next";
import { useTransactions } from "@/contexts/TransactionsContext";
import { useCategoryManagement } from "@/hooks/useCategoryManagement";
import { Category } from "@/data/finance-data";
import { ColumnDefinition } from "@/components/management/EntityCardGrid";
import EntityManagementPage from "@/components/management/EntityManagementPage";
import { Input } from "@/components/ui/input";
import { useMutation } from "@tanstack/react-query";
import { showError, showSuccess } from "@/utils/toast";
import CategoryDeduplicationDialog from "@/components/management/CategoryDeduplicationDialog";
import AddCategoryDialog from "@/components/dialogs/AddCategoryDialog";

import CleanupEntitiesDialog from "@/components/management/CleanupEntitiesDialog";

import ManageSubCategoriesDialog from "@/components/categories/ManageSubCategoriesDialog";
import { useDataProvider } from "@/context/DataProviderContext";

const CategoriesPage = () => {
  const { t } = useTranslation();
  const { invalidateAllData, transactions } = useTransactions();
  const managementProps = useCategoryManagement();
  const dataProvider = useDataProvider();

  const [editingCategoryId, setEditingCategoryId] = React.useState<
    string | null
  >(null);
  const [editedName, setEditedName] = React.useState<string>("");
  const [managingSubCategory, setManagingSubCategory] =
    React.useState<Category | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const updateCategoryNameMutation = useMutation({
    mutationFn: async ({
      categoryId,
      newName,
    }: {
      categoryId: string;
      newName: string;
    }) => {
      // Same rename as the Local API: updates every transaction, recurring
      // transaction and budget in the ledger that stores the category name.
      assertCategoryName(newName);
      await dataProvider.renameCategory(categoryId, newName.trim());
    },
    onSuccess: async () => {
      showSuccess(
        t("management.toasts.categoryRenamed", {
          defaultValue: "Category name updated successfully!",
        }),
      );
      await invalidateAllData();
      setEditingCategoryId(null);
    },
    onError: (error: unknown) =>
      showError(
        t("management.toasts.categoryRenameFailed", {
          message: (error as Error).message,
          defaultValue: "Failed to update category name: {{message}}",
        }),
      ),
  });

  const startEditing = (category: { id: string; name: string }) => {
    setEditingCategoryId(category.id);
    setEditedName(category.name);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const handleSaveName = (categoryId: string, originalName: string) => {
    if (editedName.trim() === "" || editedName === originalName) {
      setEditingCategoryId(null);
      return;
    }
    updateCategoryNameMutation.mutate({
      categoryId,
      newName: editedName.trim(),
    });
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") event.currentTarget.blur();
    else if (event.key === "Escape") setEditingCategoryId(null);
  };

  // Pre-calculate sub-category counts to avoid running this per row render if it becomes expensive,
  // though for decent list sizes useMemo in cellRenderer or here is fine.
  // Actually, let's just do it in the cellRenderer for simplicity as long as N is small.
  // Better: create a map.
  const { counts, subCategoriesMap } = React.useMemo(() => {
    const counts: Record<string, number> = {};
    const subCategoriesMap: Record<string, Set<string>> = {};

    transactions.forEach((t) => {
      if (t.sub_category && t.category) {
        if (!subCategoriesMap[t.category])
          subCategoriesMap[t.category] = new Set();
        subCategoriesMap[t.category].add(t.sub_category);
      }
    });

    Object.keys(subCategoriesMap).forEach((cat) => {
      counts[cat] = subCategoriesMap[cat].size;
    });
    return { counts, subCategoriesMap };
  }, [transactions]);

  const customFilter = (data: Category[], searchTerm: string) => {
    if (!searchTerm) return data;
    const lowerTerm = searchTerm.toLowerCase();
    return data.filter((category) => {
      const nameMatch = category.name.toLowerCase().includes(lowerTerm);
      const subMatch =
        subCategoriesMap[category.name] &&
        Array.from(subCategoriesMap[category.name]).some((sub) =>
          sub.toLowerCase().includes(lowerTerm),
        );
      return nameMatch || subMatch;
    });
  };

  const columns: ColumnDefinition<Category>[] = [
    {
      header: t("management.columns.name", { defaultValue: "Name" }),
      accessor: "name",
      cellRenderer: (item) =>
        editingCategoryId === item.id ? (
          <Input
            ref={inputRef}
            value={editedName}
            onChange={(e) => setEditedName(e.target.value)}
            onBlur={() => handleSaveName(item.id, item.name)}
            onKeyDown={(e) => handleKeyDown(e)}
            disabled={updateCategoryNameMutation.isPending}
            className="h-8"
          />
        ) : (
          <button
            type="button"
            onClick={() => managementProps.handleCategoryNameClick(item.name)}
            className="cursor-pointer border-0 bg-transparent p-0 text-left hover:text-primary hover:underline text-slate-700 dark:text-slate-200 font-medium"
          >
            {item.name}
          </button>
        ),
    },
    {
      header: t("management.columns.subCategories", {
        defaultValue: "Sub-categories",
      }),
      accessor: (item) => counts[item.name] || 0,
      card: "meta",
      unit: true,
      cellRenderer: (item) => {
        const count = counts[item.name] || 0;
        const searchTerm = managementProps.searchTerm;
        let matchedSubs: string[] = [];

        if (searchTerm && subCategoriesMap[item.name]) {
          matchedSubs = Array.from(subCategoriesMap[item.name]).filter((sub) =>
            sub.toLowerCase().includes(searchTerm.toLowerCase()),
          );
        }

        return (
          <button
            type="button"
            className="flex cursor-pointer flex-col gap-1 border-0 bg-transparent p-0 text-left text-sm text-slate-600 hover:text-primary dark:text-slate-400"
            onClick={(e) => {
              e.stopPropagation();
              setManagingSubCategory(item);
            }}
          >
            <span>
              {count} {count === 1 ? "sub-category" : "sub-categories"}
            </span>
            {matchedSubs.length > 0 && (
              <span className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">
                Matches: {matchedSubs.slice(0, 3).join(", ")}
                {matchedSubs.length > 3
                  ? ` +${matchedSubs.length - 3} more`
                  : ""}
              </span>
            )}
          </button>
        );
      },
    },
    {
      header: t("management.columns.transactions", {
        defaultValue: "Transactions",
      }),
      accessor: (item) => item.totalTransactions || 0,
      card: "meta",
      unit: true,
      cellRenderer: (item) => (
        <button
          type="button"
          className="cursor-pointer border-0 bg-transparent p-0 text-left text-sm font-medium text-slate-700 hover:text-primary hover:underline dark:text-slate-200"
          onClick={() => managementProps.handleCategoryNameClick(item.name)}
        >
          {item.totalTransactions || 0}
        </button>
      ),
    },
  ];

  return (
    <div>
      <EntityManagementPage
        title={t("management.entities.category.title", {
          defaultValue: "Categories",
        })}
        subtitle={t("pages.categories.subtitle", {
          defaultValue: "Groups like Groceries that make spending clear.",
        })}
        entityName={t("management.entities.category.singular", {
          defaultValue: "Category",
        })}
        entityNamePlural={t("management.entities.category.plural", {
          defaultValue: "categories",
        })}
        data={managementProps.categories}
        isLoading={managementProps.isLoadingCategories}
        columns={columns}
        AddEditDialogComponent={(props) => (
          <AddCategoryDialog
            isOpen={props.isOpen}
            onOpenChange={props.onOpenChange}
            onSubmit={(name) =>
              managementProps.addCategoryMutation.mutate(name)
            }
            isSubmitting={managementProps.addCategoryMutation.isPending}
          />
        )}
        isDeletable={(item) => item.name !== "Others"}
        customEditHandler={startEditing}
        isEditing={(id) => editingCategoryId === id}
        isUpdating={updateCategoryNameMutation.isPending}
        {...managementProps}
        selectedEntity={managementProps.selectedEntity}
        refetch={managementProps.refetchCategories}
        DeduplicationDialogComponent={CategoryDeduplicationDialog}
        CleanupDialogComponent={(props) => (
          <CleanupEntitiesDialog {...props} entityType="category" />
        )}
        customFilter={customFilter}
        searchPlaceholder={t("management.search.categories", {
          defaultValue: "Search categories",
        })}
        // A short list is shown whole, not in pages (20 categories were
        // shown 10 at a time, and Select all then skipped the rest).
        disablePagination={true}
      />
      <ManageSubCategoriesDialog
        isOpen={!!managingSubCategory}
        onOpenChange={(open) => !open && setManagingSubCategory(null)}
        category={managingSubCategory}
      />
    </div>
  );
};

export default CategoriesPage;
