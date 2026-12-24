import { useEffect, useId, useRef } from 'react';
import { AlertTriangle } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = true,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.returnValue = '';
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const val = dialog.returnValue;
    dialog.returnValue = '';
    if (val === 'confirm') {
      onConfirm();
    } else {
      onCancel();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="lab-dialog"
      aria-labelledby={titleId}
      aria-describedby={descId}
      onClose={handleClose}
      onCancel={(e) => {
        e.preventDefault();
        dialogRef.current?.close('cancel');
      }}
    >
      <div className="flex items-start gap-3.5">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
            destructive
              ? 'border-[#FF5263]/40 bg-[#FF5263]/15 text-[#FF5263]'
              : 'border-[#00C8FF]/40 bg-[#00C8FF]/15 text-[#00C8FF]'
          }`}
        >
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="flex-1">
          <h1 id={titleId} className="font-display text-lg font-semibold text-[#EAF2FF]">
            {title}
          </h1>
          <p id={descId} className="mt-1.5 text-sm leading-relaxed text-[#8293AA]">
            {description}
          </p>
        </div>
      </div>

      <form method="dialog" className="mt-6 flex items-center justify-end gap-2.5">
        <button
          type="submit"
          value="cancel"
          autoFocus
          className="inline-flex min-h-9 items-center rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-[#EAF2FF] transition hover:bg-white/10"
        >
          {cancelLabel}
        </button>
        <button
          type="submit"
          value="confirm"
          className={`inline-flex min-h-9 items-center rounded-lg px-4 py-2 text-sm font-semibold transition ${
            destructive
              ? 'bg-[#FF5263] text-white hover:bg-[#FF5263]/90'
              : 'bg-[#00C8FF] text-[#080D18] hover:bg-[#00C8FF]/90'
          }`}
        >
          {confirmLabel}
        </button>
      </form>
    </dialog>
  );
}
