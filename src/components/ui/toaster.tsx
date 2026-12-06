import { useToast } from "@/hooks/use-toast";
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/components/ui/toast";
import { statusIcons } from "@/components/ui/statusStyles";

export function Toaster() {
  const { toasts } = useToast();

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, ...props }) {
        // Each kind has its own icon, so colour is never the only signal.
        const Icon =
          props.variant === "destructive"
            ? statusIcons.error
            : props.variant === "warning" ||
                props.variant === "info" ||
                props.variant === "success"
              ? statusIcons[props.variant]
              : null;
        return (
          <Toast key={id} {...props}>
            {Icon && <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />}
            <div className="grid flex-1 gap-1">
              {title && <ToastTitle>{title}</ToastTitle>}
              {description && (
                <ToastDescription>{description}</ToastDescription>
              )}
            </div>
            {action}
            <ToastClose />
          </Toast>
        );
      })}
      <ToastViewport />
    </ToastProvider>
  );
}
