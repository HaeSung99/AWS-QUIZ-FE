import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex flex-1 items-center justify-center bg-canvas px-4 py-16 text-fg">
      <div className="w-full max-w-md rounded-xl border border-border-default bg-surface p-6 text-center shadow-card">
        <h1 className="text-lg font-semibold">페이지를 찾지 못했습니다</h1>
        <p className="mt-2 text-sm text-fg-muted">주소가 바뀌었거나 없는 페이지입니다.</p>
        <Link
          href="/"
          className="mt-4 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-fg hover:bg-primary-hover"
        >
          메인으로
        </Link>
      </div>
    </main>
  );
}
