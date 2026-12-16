"use client";

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex flex-1 items-center justify-center bg-canvas px-4 py-16 text-fg">
      <div className="w-full max-w-md rounded-xl border border-border-default bg-surface p-6 text-center shadow-card">
        <h1 className="text-lg font-semibold">화면을 불러오지 못했습니다</h1>
        <p className="mt-2 text-sm text-fg-muted">{error.message || "잠시 후 다시 시도해 주세요."}</p>
        <button
          type="button"
          onClick={reset}
          className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-fg hover:bg-primary-hover"
        >
          다시 시도
        </button>
      </div>
    </main>
  );
}
