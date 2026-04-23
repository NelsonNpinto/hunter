import Modal from './Modal';
import { AlertTriangle } from 'lucide-react';

/**
 * Confirm dialog for destructive actions.
 */
export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Are you sure?',
  message,
  confirmLabel = 'Confirm',
  confirmClass = 'bg-danger text-white hover:bg-red-800',
  loading = false,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      maxWidth="max-w-md"
      footer={
        <>
          <button
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 text-sm font-sans font-medium text-stone-600 hover:text-stone-900 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={`px-4 py-2 rounded text-sm font-sans font-medium transition-all active:scale-[0.98] ${confirmClass} disabled:opacity-50`}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </>
      }
    >
      <div className="flex items-start gap-4">
        <div className="w-10 h-10 rounded-full bg-danger-bg flex items-center justify-center shrink-0">
          <AlertTriangle size={18} className="text-danger" />
        </div>
        <p className="font-sans text-sm text-stone-600 leading-relaxed mt-1">{message}</p>
      </div>
    </Modal>
  );
}
