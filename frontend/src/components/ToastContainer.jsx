import React from 'react';
import { useToast } from '../context/ToastContext';

export default function ToastContainer() {
  const { toasts } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div className="toast-notification" role="status" aria-live="polite">
      {toasts.map((toast) => {
        const iconClass =
          toast.type === 'success'
            ? 'fa-circle-check'
            : toast.type === 'warning'
            ? 'fa-triangle-exclamation'
            : toast.type === 'error'
            ? 'fa-circle-xmark'
            : 'fa-circle-info';

        return (
          <div key={toast.id} className={`toast-item toast-${toast.type}`}>
            <i className={`fa-solid ${iconClass}`} aria-hidden="true" />
            <span>{toast.message}</span>
          </div>
        );
      })}
    </div>
  );
}
