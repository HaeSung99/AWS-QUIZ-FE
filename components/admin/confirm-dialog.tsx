"use client";

import { Modal } from "@/components/modal";

export function ConfirmDialog({
  open,
  message,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  message: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      titleId="admin-confirm-title"
      className="w-full max-w-md rounded-xl border border-border-default bg-surface p-5 shadow-elevated"
    >
      <h2 id="admin-confirm-title" className="text-lg font-semibold text-fg">
        작업 확인
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-fg-muted">{message}</p>
      <div className="mt-5 flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="cursor-pointer rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-fg transition hover:bg-surface-hover"
        >
          취소
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="cursor-pointer rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-fg transition hover:bg-primary-hover"
        >
          확인
        </button>
      </div>
    </Modal>
  );
}
