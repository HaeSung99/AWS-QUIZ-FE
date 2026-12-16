"use client";

import { isApiConfigured, isAuthStorageConfigured } from "@/lib/api";
import { useAuthSnapshot, useClientReady } from "@/lib/use-auth";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const NAV = [
  { href: "/admin", label: "통계", exact: true },
  { href: "/admin/notice", label: "공지", exact: false },
  { href: "/admin/workbook", label: "문제집", exact: false },
  { href: "/admin/reports", label: "신고함", exact: false },
] as const;

function isActive(pathname: string, href: string, exact: boolean) {
  return exact ? pathname === href : pathname.startsWith(href);
}

export function AdminFrame({ children }: { children: ReactNode }) {
  const ready = useClientReady();
  const pathname = usePathname();
  const { isLoggedIn, isAdmin } = useAuthSnapshot();

  if (!ready) {
    return (
      <main className="flex flex-1 items-center justify-center bg-canvas text-fg-muted">
        확인 중...
      </main>
    );
  }

  if (!isApiConfigured() || !isAuthStorageConfigured()) {
    return (
      <main className="flex flex-1 items-center justify-center bg-canvas text-fg-muted">
        환경변수 설정을 확인해주세요.
      </main>
    );
  }

  if (!isLoggedIn || !isAdmin) {
    return (
      <main className="flex flex-1 items-center justify-center bg-canvas px-4">
        <div className="w-full max-w-md rounded-lg border border-border-default bg-surface p-6 text-center shadow-card">
          <h1 className="text-lg font-semibold text-fg">Admin 접근 제한</h1>
          <p className="mt-2 text-sm text-fg-muted">관리자 계정으로 로그인해야 합니다.</p>
          <div className="mt-4 flex items-center justify-center gap-3">
            <Link
              href="/login"
              className="rounded-md border border-border-strong px-3 py-1.5 text-sm text-fg hover:bg-surface-hover"
            >
              로그인
            </Link>
            <Link href="/" className="text-sm text-primary-text hover:underline">
              메인으로
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex flex-1 flex-col bg-canvas text-fg md:flex-row">
      <aside className="hidden w-60 shrink-0 border-r border-border-default bg-surface p-4 md:block">
        <h1 className="text-base font-semibold text-fg">Admin Dashboard</h1>
        <div className="mt-5 flex flex-col gap-2">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={
                  active
                    ? "rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-fg"
                    : "rounded-lg border border-border-default px-3 py-2 text-sm text-fg hover:bg-surface-hover"
                }
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </aside>

      <h1 className="border-b border-border-default bg-surface px-4 py-2 text-base font-semibold text-fg md:hidden">
        관리자
      </h1>
      <nav className="flex border-b border-border-default bg-surface md:hidden">
        {NAV.map((item) => {
          const active = isActive(pathname, item.href, item.exact);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={
                active
                  ? "flex-1 border-b-2 border-primary bg-primary/10 px-4 py-3 text-center text-sm font-medium text-primary-text"
                  : "flex-1 px-4 py-3 text-center text-sm text-fg-muted hover:bg-surface-hover"
              }
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <section className="flex-1 p-4 md:p-6">{children}</section>
    </main>
  );
}
