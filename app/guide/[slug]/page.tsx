"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useSyncExternalStore } from "react";

const ACCESS_TOKEN_KEY = process.env.NEXT_PUBLIC_AUTH_TOKEN_KEY;
const subscribe = () => () => {};

export default function GuideArticlePage() {
  const params = useParams<{ slug: string }>();
  const isClient = useSyncExternalStore(subscribe, () => true, () => false);
  const loggedIn = useSyncExternalStore(
    subscribe,
    () => Boolean(ACCESS_TOKEN_KEY && localStorage.getItem(ACCESS_TOKEN_KEY)),
    () => false,
  );

  if (!isClient) {
    return (
      <main className="flex min-h-screen flex-1 items-center justify-center bg-canvas px-4 text-fg">
        <p className="text-fg-muted">로그인 확인 중...</p>
      </main>
    );
  }

  if (!loggedIn) {
    return (
      <main className="flex min-h-screen flex-1 flex-col items-center justify-center bg-canvas px-4 text-fg">
        <p className="text-fg-muted">로그인 후 접근 가능합니다.</p>
        <Link
          href="/login"
          className="mt-4 text-sm text-primary-text underline-offset-2 hover:underline"
        >
          로그인하러 가기 →
        </Link>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-1 flex-col items-center justify-center bg-canvas px-4 text-fg">
      <p className="text-fg-muted">
        가이드 <span className="text-fg">{params.slug}</span> 준비 중입니다.
      </p>
      <Link
        href="/"
        className="mt-4 text-sm text-primary-text underline-offset-2 hover:underline"
      >
        ← 메인으로
      </Link>
    </main>
  );
}
