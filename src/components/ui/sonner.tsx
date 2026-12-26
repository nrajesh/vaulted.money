import { useTheme } from "@/components/theme-provider";
import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      position="top-right"
      // Messages always appear at the top, under the header, like the other
      // pop-ups (ui/toast.tsx). Sonner switches to `mobileOffset` on narrow
      // screens, so both need it.
      offset="calc(4rem + env(safe-area-inset-top))"
      // One value would count for all four sides and squeeze messages into a
      // narrow column on phones.
      mobileOffset={{
        top: "calc(4rem + env(safe-area-inset-top))",
        left: "calc(1rem + var(--safe-area-left, 0px))",
        right: "calc(1rem + var(--safe-area-right, 0px))",
      }}
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg",
          description: "group-[.toast]:text-current",
          // Same colours as ui/statusStyles.ts, written out because Tailwind
          // can only generate classes it can read.
          error:
            "group-[.toaster]:border-red-300 group-[.toaster]:bg-red-50 group-[.toaster]:text-red-900 dark:group-[.toaster]:border-red-700 dark:group-[.toaster]:bg-red-950 dark:group-[.toaster]:text-red-100",
          warning:
            "group-[.toaster]:border-amber-400 group-[.toaster]:bg-amber-50 group-[.toaster]:text-amber-900 dark:group-[.toaster]:border-amber-600 dark:group-[.toaster]:bg-amber-950 dark:group-[.toaster]:text-amber-100",
          info: "group-[.toaster]:border-blue-300 group-[.toaster]:bg-blue-50 group-[.toaster]:text-blue-900 dark:group-[.toaster]:border-white/70 dark:group-[.toaster]:bg-slate-950 dark:group-[.toaster]:text-white",
          success:
            "group-[.toaster]:border-green-300 group-[.toaster]:bg-green-50 group-[.toaster]:text-green-900 dark:group-[.toaster]:border-green-700 dark:group-[.toaster]:bg-green-950 dark:group-[.toaster]:text-green-100",
          actionButton:
            "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton:
            "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
