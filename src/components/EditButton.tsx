import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface EditButtonProps {
  /** What is edited, e.g. "Edit Home budget". Accessible name and tooltip. */
  label: string;
  onEdit: () => void;
  /** Placement, or reveal-on-hover styling chosen by the caller. */
  className?: string;
}

/**
 * The small pencil that edits one thing. It knows nothing about what it edits,
 * so cards, table rows and cells can all use it. A click never reaches the
 * card or row underneath.
 */
export function EditButton({ label, onEdit, className }: EditButtonProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn("h-9 w-9 rounded-full", className)}
      aria-label={label}
      title={label}
      onClick={(event) => {
        event.stopPropagation();
        onEdit();
      }}
    >
      <Pencil className="h-4 w-4" aria-hidden="true" />
    </Button>
  );
}
