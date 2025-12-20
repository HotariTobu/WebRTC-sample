import { useCallback } from 'react';
import { toast } from 'sonner';

export function useNotifications() {
  const success = useCallback((message: string) => {
    toast.success(message);
  }, []);

  const error = useCallback((message: string) => {
    toast.error(message);
  }, []);

  const info = useCallback((message: string) => {
    toast.info(message);
  }, []);

  const warning = useCallback((message: string) => {
    toast.warning(message);
  }, []);

  const loading = useCallback((message: string) => {
    return toast.loading(message);
  }, []);

  const dismiss = useCallback((toastId?: string | number) => {
    toast.dismiss(toastId);
  }, []);

  const promise = useCallback(
    <T>(
      promise: Promise<T>,
      messages: {
        loading: string;
        success: string | ((data: T) => string);
        error: string | ((err: unknown) => string);
      }
    ) => {
      return toast.promise(promise, messages);
    },
    []
  );

  return {
    success,
    error,
    info,
    warning,
    loading,
    dismiss,
    promise,
  };
}
