import { fetchNoticesForServer } from "@/lib/api";
import { RefreshButton } from "@/components/retry-button";
import { SITE_ORIGIN } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "공지사항",
  description:
    "AWS Quiz KR 공지사항. 서비스 안내·점검·업데이트. AWS 자격증 퀴즈·문제집 이용 시 참고하세요.",
  alternates: { canonical: `${SITE_ORIGIN}/notice` },
};

export default async function NoticePage() {
  const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";
  const notices = await fetchNoticesForServer(apiBaseUrl);

  return (
    <main className="flex flex-1 flex-col bg-canvas px-4 py-8 text-fg">
      <div className="mx-auto w-full max-w-2xl">
        <div className="mb-6 flex items-center justify-between gap-4">
          <h1 className="text-lg font-semibold text-fg">공지사항</h1>
          <Link
            href="/"
            className="shrink-0 text-sm text-primary-text underline-offset-2 hover:underline"
          >
            ← 메인으로
          </Link>
        </div>
        {!notices.ok ? (
          <div className="rounded-lg border border-danger/40 bg-danger-soft px-4 py-8 text-center text-sm text-fg">
            <p>{notices.error}</p>
            <RefreshButton />
          </div>
        ) : notices.data.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border-strong px-4 py-8 text-center text-sm text-fg-subtle">
            등록된 공지가 없습니다.
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {notices.data.map((item) => (
              <li
                key={item.id}
                className="rounded-lg border border-border-default bg-surface px-4 py-3 shadow-card"
              >
                <p className="text-sm font-medium text-fg">
                  {item.pinned ? (
                    <span className="mr-1.5 text-warning">[필독]</span>
                  ) : null}
                  {item.title}
                </p>
                <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-fg-muted">
                  {item.body}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
