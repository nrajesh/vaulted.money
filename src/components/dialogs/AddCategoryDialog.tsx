import { useTranslation } from "react-i18next";
import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
});

interface AddCategoryDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onSubmit: (name: string) => void;
  isSubmitting?: boolean;
}

/**
 * Dialog for adding a new category.
 *
 * Replaces the previous `window.prompt()` flow, which is unsupported in the
 * Electron renderer and silently failed there. A real dialog works across the
 * web, Electron, and Capacitor targets.
 */
const AddCategoryDialog: React.FC<AddCategoryDialogProps> = ({
  isOpen,
  onOpenChange,
  onSubmit,
  isSubmitting = false,
}) => {
  const { t } = useTranslation();
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: "" },
  });

  React.useEffect(() => {
    if (isOpen) form.reset({ name: "" });
  }, [isOpen, form]);

  const formId = React.useId();

  const handleSubmit = (values: z.infer<typeof formSchema>) => {
    onSubmit(values.name.trim());
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent
        unsaved={form.formState.isDirty}
        phoneSheet={{
          title: "Add category",
          save: { form: formId, disabled: isSubmitting },
        }}
      >
        <DialogHeader data-wide-only="">
          <DialogTitle>Add category</DialogTitle>
          <DialogDescription>
            Create a new category to organize your transactions.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            id={formId}
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., Groceries, Utilities, etc."
                      autoFocus
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline" data-sheet-action="">
                  {t("common.cancel", { defaultValue: "Cancel" })}
                </Button>
              </DialogClose>
              <Button
                type="submit"
                disabled={isSubmitting}
                data-sheet-action=""
              >
                {isSubmitting ? "Adding..." : "Add"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default AddCategoryDialog;
