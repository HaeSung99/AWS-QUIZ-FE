"use client";

import { useRouter } from "next/navigation";

const buttonClass =
  "mt-3 inline-flex cursor-pointer items-center justify-center rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-fg hover:bg-primary-hover";

export function RetryButton({
  onRetry,
  label = "다시 시도",
}: {
  onRetry: () => void;
  label?: string;
}) {
  return (
    <button type="button" onClick={onRetry} className={buttonClass}>
      {label}
    </button>
  );
}

export function RefreshButton({ label = "다시 시도" }: { label?: string }) {
  const router = useRouter();
  return (
    <button type="button" onClick={() => router.refresh()} className={buttonClass}>
      {label}
    </button>
  );
}
