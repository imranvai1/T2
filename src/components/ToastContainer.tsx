import React from 'react';
import { X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex max-w-sm flex-col gap-2"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-xs font-medium shadow-lg ${
            t.tone === 'error'
              ? 'border-red-300 bg-red-950 text-red-50'
              : t.tone === 'success'
              ? 'border-[#B99B65]/50 bg-[#102B2B] text-[#F5F3ED]'
              : 'border-[#102B2B]/20 bg-white text-[#102B2B]'
          }`}
        >
          <span>{t.text}</span>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            aria-label="Dismiss notification"
            className="opacity-70 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
