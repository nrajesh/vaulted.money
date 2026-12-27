import * as React from "react";
import { useTranslation } from "react-i18next";
import type AddEditTransactionDialog from "@/components/dialogs/AddEditTransactionDialog";
import { lazyPart } from "@/utils/lazyPart";
import { showError } from "@/utils/toast";

type Props = React.ComponentProps<typeof AddEditTransactionDialog>;

const loadDialog = () =>
  import("@/components/dialogs/AddEditTransactionDialog");

/** Stands in when the form could not be fetched: says so instead of nothing. */
const DialogMissing = ({ isOpen, onOpenChange }: Props) => {
  const { t } = useTranslation();
  React.useEffect(() => {
    if (!isOpen) return;
    showError(
      t("loading.partMissing", {
        defaultValue: "This could not be opened. Reload the app and try again.",
      }),
    );
    onOpenChange(false);
  }, [isOpen, onOpenChange, t]);
  return null;
};

const Dialog = lazyPart<Props>(loadDialog, DialogMissing);

/**
 * The transaction form, fetched on its own because it is large and most visits
 * start by reading. It is fetched quietly once the page has settled, so the
 * first tap on Add does not wait for it.
 */
const LazyAddEditTransactionDialog = (props: Props) => {
  const [wasOpened, setWasOpened] = React.useState(props.isOpen);
  if (props.isOpen && !wasOpened) setWasOpened(true);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      loadDialog().catch(() => undefined);
    }, 2000);
    return () => window.clearTimeout(timer);
  }, []);

  // Stays mounted after the first opening, so closing can animate.
  if (!wasOpened) return null;
  return (
    <React.Suspense fallback={null}>
      <Dialog {...props} />
    </React.Suspense>
  );
};

export default LazyAddEditTransactionDialog;
