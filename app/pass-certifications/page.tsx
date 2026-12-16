"use client";

import { useMemo, useState } from "react";
import Image from "next/image";

const PAGE_SIZE = 8;

const PASS_CERTIFICATIONS = [
  {
    id: 1,
    badgeImageSrc: "/img/aws-certified-solutions-architect-associate.png",
    verificationUrl: "https://www.credly.com/badges/fd00abd0-fa03-48b7-86fe-2d6a49d813bb/public_url",
    passedAt: "2026.05.31",
    review: "똑같은 상황 문제 15개, 같은 유형 문제 30개, 유사 유형 문제 15개 정도 출제되어 여유롭게 해결할 수 있었습니다.",
  },
] as const;

export default function PassCertificationsPage() {
  const [pageIndex, setPageIndex] = useState(0);
  const totalPages = Math.ceil(PASS_CERTIFICATIONS.length / PAGE_SIZE);

  const visibleCertifications = useMemo(() => {
    const start = pageIndex * PAGE_SIZE;
    return PASS_CERTIFICATIONS.slice(start, start + PAGE_SIZE);
  }, [pageIndex]);

  return (
    <main className="flex-1 bg-canvas px-4 py-8 text-fg">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <section className="rounded-3xl border border-border-default bg-surface p-5 shadow-card sm:p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-primary-text">AWS Quiz KR</p>
              <h1 className="mt-2 text-2xl font-bold tracking-tight text-fg sm:text-3xl">
                합격 인증
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPageIndex((current) => Math.max(current - 1, 0))}
                disabled={pageIndex === 0}
                className="rounded-xl border border-border-strong px-4 py-2 text-sm font-semibold text-fg-muted transition hover:border-primary hover:text-primary-text disabled:cursor-not-allowed disabled:opacity-40"
              >
                이전
              </button>
              <span className="min-w-14 text-center text-sm text-fg-muted">
                {pageIndex + 1} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() =>
                  setPageIndex((current) => Math.min(current + 1, totalPages - 1))
                }
                disabled={pageIndex >= totalPages - 1}
                className="rounded-xl border border-border-strong px-4 py-2 text-sm font-semibold text-fg-muted transition hover:border-primary hover:text-primary-text disabled:cursor-not-allowed disabled:opacity-40"
              >
                다음
              </button>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {visibleCertifications.map((item) => (
              <article
                key={item.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-border-default bg-surface-2 sm:aspect-[1/2]"
              >
                <div className="flex min-h-0 flex-[3] items-center justify-center bg-surface p-3">
                  <Image
                    src={item.badgeImageSrc}
                    alt="합격 뱃지"
                    width={200}
                    height={200}
                    priority
                    className="h-full w-full rounded-xl object-contain"
                  />
                </div>
                <div className="flex flex-[2] flex-col justify-between gap-4 border-t border-border-default p-4">
                  <p className="line-clamp-5 break-keep text-[15px] font-medium leading-7 tracking-[-0.01em] text-fg">
                    {item.review}
                  </p>
                  <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-end sm:justify-between">
                    <time className="shrink-0 text-xs font-medium text-fg-subtle">
                      {item.passedAt}
                    </time>
                    <a
                      href={item.verificationUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="whitespace-nowrap rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold tracking-[-0.01em] text-primary-fg transition hover:bg-primary-hover"
                    >
                      뱃지 인증 확인하기
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
