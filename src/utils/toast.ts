import { toast } from "sonner";

/** `description` is a second, quieter line; `duration` is in milliseconds. */
export const showSuccess = (
  message: string,
  options?: { description?: string; duration?: number },
) => {
  if (options) toast.success(message, options);
  else toast.success(message);
};

export const showError = (message: string) => {
  toast.error(message);
};

export const showWarning = (message: string) => {
  toast.warning(message);
};

export const showInfo = (message: string) => {
  toast.info(message);
};

export const showLoading = (message: string) => {
  return toast.loading(message);
};

export const dismissToast = (toastId: string) => {
  toast.dismiss(toastId);
};
