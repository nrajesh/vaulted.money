import { continuitySync } from "@/utils/continuitySync";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { useDataProvider } from "@/context/DataProviderContext";

/** Every attachment query starts with this key, so one call refreshes them. */
export const ATTACHMENTS_QUERY_KEY = "attachments";

/**
 * Which of the given (visible) transactions have an attachment. One query per
 * page of rows; reads ids only, never file data.
 */
export const useAttachmentIds = (transactionIds: string[]): Set<string> => {
  const dataProvider = useDataProvider();
  const sortedIds = useMemo(() => [...transactionIds].sort(), [transactionIds]);
  const { data } = useQuery({
    queryKey: [ATTACHMENTS_QUERY_KEY, "ids", sortedIds],
    queryFn: () => dataProvider.listAttachmentTransactionIds(sortedIds),
    enabled: sortedIds.length > 0,
    staleTime: 30_000,
  });
  return useMemo(() => new Set(data ?? []), [data]);
};

/** The ledger's attachment count and size, for Settings. */
export const useAttachmentStorage = (ledgerId: string | undefined) => {
  const dataProvider = useDataProvider();
  return useQuery({
    queryKey: [ATTACHMENTS_QUERY_KEY, "storage", ledgerId],
    queryFn: () => dataProvider.getAttachmentStorage(ledgerId!),
    enabled: Boolean(ledgerId),
  });
};

/** Call after adding, replacing or removing an attachment, or deleting rows. */
export const useRefreshAttachments = () => {
  const queryClient = useQueryClient();
  return useCallback(() => {
    // A bill was attached, replaced or removed: tell the partner's device.
    continuitySync.notifyChange();
    return queryClient.invalidateQueries({
      queryKey: [ATTACHMENTS_QUERY_KEY],
    });
  }, [queryClient]);
};
