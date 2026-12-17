"use client";

import { LoginForm } from "@/components/login-form";
import { SocialLoginButtons } from "@/components/social-login-buttons";
import { safeReturnPath } from "@/lib/return-to";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

function LoginPageContent() {
  const searchParams = useSearchParams();
  const returnTo = safeReturnPath(searchParams.get("returnTo"));

  return (
    <main className="flex flex-1 items-center justify-center bg-canvas px-4 py-10 text-fg">
      <div className="w-full max-w-md rounded-xl border border-border-default bg-surface p-6 shadow-card">
        <h1 className="text-lg font-semibold text-fg">로그인</h1>
        {returnTo && (
          <p className="mt-2 text-sm text-primary-text">
            로그인하면 원래 페이지로 돌아갑니다.
          </p>
        )}
        <LoginForm returnTo={returnTo} idPrefix="login" showForgotLink={false} />
        <SocialLoginButtons returnTo={returnTo} />
        <div className="mt-4 flex items-center justify-between text-sm">
          <Link href="/signup" className="text-primary-text hover:underline">
            회원가입
          </Link>
          <Link href="/forgot-password" className="text-primary-text hover:underline">
            비밀번호 찾기
          </Link>
        </div>
        <Link href="/" className="mt-3 block text-right text-sm text-primary-text hover:underline">
          메인으로
        </Link>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <main className="flex flex-1 items-center justify-center bg-canvas px-4 py-10 text-fg">
        <div className="w-full max-w-md rounded-xl border border-border-default bg-surface p-6 shadow-card">
          <p className="text-center text-fg-muted">로딩 중...</p>
        </div>
      </main>
    }>
      <LoginPageContent />
    </Suspense>
  );
}
