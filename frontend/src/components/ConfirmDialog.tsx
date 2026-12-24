import { useEffect, useId, useRef } from 'react';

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
      <h1 id={titleId} className="text-[15px] font-semibold text-[#E6EDF3]">
        {title}
      </h1>
      <p id={descId} className="mt-1.5 text-[13px] leading-relaxed text-[#8B949E]">
        {description}
      </p>

      <form method="dialog" className="mt-5 flex items-center justify-end gap-2">
        <button
          type="submit"
          value="cancel"
          autoFocus
          className="inline-flex h-8 items-center rounded-[6px] border border-[#30363D] bg-[#21262D] px-3 text-[13px] font-medium text-[#E6EDF3] hover:bg-[#30363D]/60"
        >
          {cancelLabel}
        </button>
        <button
          type="submit"
          value="confirm"
          className={`inline-flex h-8 items-center rounded-[6px] px-3 text-[13px] font-medium text-white ${
            destructive
              ? 'bg-[#F85149] hover:bg-[#F85149]/90'
              : 'bg-[#2F81F7] hover:bg-[#388BFD]'
          }`}
        >
          {confirmLabel}
        </button>
      </form>
    </dialog>
  );
}
