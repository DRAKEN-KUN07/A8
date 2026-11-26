import { AlertCircle, CheckCircle2, Info, RefreshCw, X } from 'lucide-react';

export function ErrorBanner({ message, onRetry, onDismiss }) {
  if (!message) return null;

  return (
    <div className="error-banner" role="alert">
      <div className="error-banner-body">
        <AlertCircle size={18} />
        <span>{message}</span>
      </div>
      <div className="error-banner-actions">
        {onRetry && (
          <button type="button" className="btn btn-secondary-sm" onClick={onRetry}>
            <RefreshCw size={13} />
            <span>Retry</span>
          </button>
        )}
        <button
          type="button"
          className="icon-btn"
          aria-label="Dismiss error"
          onClick={onDismiss}
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}

export function Toast({ toast, onDismiss }) {
  if (!toast) return null;

  return (
    <div className={`toast toast-${toast.type}`} role="status" aria-live="polite">
      {toast.type === 'info' ? <Info size={16} /> : <CheckCircle2 size={16} />}
      <span>{toast.message}</span>
      <button
        type="button"
        className="icon-btn"
        aria-label="Dismiss notification"
        onClick={onDismiss}
      >
        <X size={14} />
      </button>
    </div>
  );
}
