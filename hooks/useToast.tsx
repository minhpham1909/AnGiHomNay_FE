import { useState, useCallback } from 'react';
import Toast from '@/components/ui/Toast';

type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastState {
  message: string;
  type: ToastType;
  visible: boolean;
}

export function useToast() {
  const [toast, setToast] = useState<ToastState>({
    message: '',
    type: 'info',
    visible: false,
  });

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    setToast({ message, type, visible: true });
  }, []);

  const hideToast = useCallback(() => {
    setToast((prev) => ({ ...prev, visible: false }));
  }, []);

  const ToastComponent = toast.visible ? (
    <Toast
      message={toast.message}
      type={toast.type}
      onClose={hideToast}
      visible={toast.visible}
    />
  ) : null;

  return {
    showToast,
    hideToast,
    ToastComponent,
  };
}

