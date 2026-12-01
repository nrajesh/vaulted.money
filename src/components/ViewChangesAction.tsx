import { Link } from "react-router-dom";
import { ToastAction } from "@/components/ui/toast";

/** The "View changes" button on the message after a bulk action. */
export const viewChangesAction = (label: string, runId?: string | null) => (
  <ToastAction altText={label} asChild>
    <Link to={runId ? `/change-history?run=${runId}` : "/change-history"}>
      {label}
    </Link>
  </ToastAction>
);
