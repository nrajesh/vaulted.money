"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";

import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useReturnFocus } from "@/hooks/useReturnFocus";
import { useIsCompactScreen } from "@/hooks/use-mobile";

/** True inside a window that is showing as a phone sheet. */
const PhoneSheetContext = React.createContext(false);

export interface PhoneSheet {
  title: string;
  save: {
    /** The id of the form to submit, or give `onClick`. */
    form?: string;
    onClick?: () => void;
    disabled?: boolean;
    label?: string;
  };
  /** The window's content brings its own padding. */
  flush?: boolean;
}

const Dialog = DialogPrimitive.Root;

const DialogTrigger = DialogPrimitive.Trigger;

const DialogPortal = DialogPrimitive.Portal;

const DialogClose = DialogPrimitive.Close;

const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      "fixed inset-0 z-50 bg-background/80 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      className,
    )}
    {...props}
  />
));
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & {
    /** Extra classes for the close button, e.g. to keep it clear of an inner scrollbar. */
    closeClassName?: string;
    /** For a full-screen form that has its own Cancel button. */
    hideClose?: boolean;
    /**
     * Add and edit windows: on a phone, fill the screen with Cancel, the title
     * and Save in a bar that stays put. Buttons marked `data-sheet-action` in
     * the footer give way to it.
     */
    phoneSheet?: PhoneSheet;
    /** The form holds changes: ask before Escape, a tap outside, X or the
     *  phone's Cancel throws them away. */
    unsaved?: boolean;
  }
>(
  (
    {
      className,
      closeClassName,
      hideClose,
      phoneSheet,
      unsaved,
      onEscapeKeyDown,
      onInteractOutside,
      children,
      onOpenAutoFocus,
      onCloseAutoFocus,
      ...props
    },
    ref,
  ) => {
    const { t } = useTranslation();
    const returnFocus = useReturnFocus(onOpenAutoFocus, onCloseAutoFocus);
    const isCompact = useIsCompactScreen();
    // Stops the closing event when the person wants to keep what they typed.
    const keep = (event: { preventDefault: () => void }) => {
      if (
        unsaved &&
        !window.confirm(
          t("unsaved.discard", {
            defaultValue: "Discard the changes you made?",
          }),
        )
      )
        event.preventDefault();
    };
    const guard = {
      onEscapeKeyDown: (event: KeyboardEvent) => {
        onEscapeKeyDown?.(event);
        keep(event);
      },
      onInteractOutside: (
        event: Parameters<NonNullable<typeof onInteractOutside>>[0],
      ) => {
        onInteractOutside?.(event);
        if (!event.defaultPrevented) keep(event);
      },
    };
    if (phoneSheet && isCompact) {
      return (
        <DialogPortal>
          <DialogOverlay />
          <DialogPrimitive.Content
            ref={ref}
            className="fixed inset-0 z-50 flex h-dvh flex-col bg-background pl-[var(--safe-area-left)] pr-[var(--safe-area-right)] pt-[env(safe-area-inset-top)] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
            aria-describedby={undefined}
            {...returnFocus}
            {...props}
            {...guard}
          >
            <div className="grid shrink-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 border-b px-2 py-2">
              <DialogPrimitive.Close
                onClick={keep}
                className="h-11 rounded-md px-3 text-base font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {t("common.cancel", { defaultValue: "Cancel" })}
              </DialogPrimitive.Close>
              <DialogPrimitive.Title className="break-words text-center text-base font-semibold leading-snug">
                {phoneSheet.title}
              </DialogPrimitive.Title>
              <Button
                type={phoneSheet.save.form ? "submit" : "button"}
                form={phoneSheet.save.form}
                onClick={phoneSheet.save.onClick}
                disabled={phoneSheet.save.disabled}
                className="h-11 px-3 text-base"
              >
                {phoneSheet.save.label ??
                  t("dialogs.addEditTransaction.actions.saveShort", {
                    defaultValue: "Save",
                  })}
              </Button>
            </div>
            <div
              className={cn(
                "min-h-0 flex-1 overflow-y-auto overflow-x-hidden pb-[env(safe-area-inset-bottom)]",
                !phoneSheet.flush && "phone-fields space-y-4 p-4",
              )}
            >
              <PhoneSheetContext.Provider value>
                {children}
              </PhoneSheetContext.Provider>
            </div>
          </DialogPrimitive.Content>
        </DialogPortal>
      );
    }
    return (
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content
          ref={ref}
          className={cn(
            "fixed left-[50%] top-[50%] z-50 grid w-[calc(100%-1rem)] max-h-[calc(100dvh-1rem-2*max(env(safe-area-inset-top),env(safe-area-inset-bottom)))] max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 overflow-y-auto border bg-background p-4 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] rounded-2xl sm:rounded-lg sm:p-6 md:w-full",
            className,
          )}
          // Every dialog sets its own title. Radix warns about a missing description,
          // so opt out unless one is given.
          aria-describedby={undefined}
          {...returnFocus}
          {...props}
          {...guard}
        >
          {children}
          {/* 44×44px target for every dialog (same size as the sheet's close button). The icon stays 16px. */}
          {!hideClose && (
            <DialogPrimitive.Close
              onClick={keep}
              className={cn(
                "absolute right-3 top-3 sm:right-4 sm:top-4 flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground ring-offset-background transition-colors hover:bg-accent hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent",
                closeClassName,
              )}
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">
                {t("dialogs.common.close", { defaultValue: "Close" })}
              </span>
            </DialogPrimitive.Close>
          )}
        </DialogPrimitive.Content>
      </DialogPortal>
    );
  },
);
DialogContent.displayName = DialogPrimitive.Content.displayName;

const DialogHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      // Right padding keeps a long title clear of the 44px close button.
      "flex flex-col space-y-1.5 pr-10 text-left",
      className,
    )}
    {...props}
  />
);
DialogHeader.displayName = "DialogHeader";

const DialogFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => {
  const inSheet = React.useContext(PhoneSheetContext);
  return (
    <div
      className={cn(
        "flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2",
        className,
        inSheet && "gap-2 [&>[data-sheet-action]]:hidden",
      )}
      {...props}
    />
  );
};
DialogFooter.displayName = "DialogFooter";

const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => {
  if (React.useContext(PhoneSheetContext)) return null;
  return (
    <DialogPrimitive.Title
      ref={ref}
      className={cn(
        "text-lg font-semibold leading-none tracking-tight",
        className,
      )}
      {...props}
    />
  );
});
DialogTitle.displayName = DialogPrimitive.Title.displayName;

const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("text-sm text-muted-foreground", className)}
    {...props}
  />
));
DialogDescription.displayName = DialogPrimitive.Description.displayName;

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogClose,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
};
