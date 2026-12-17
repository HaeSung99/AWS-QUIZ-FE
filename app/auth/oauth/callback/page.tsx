"use client";

import { authApi, getApiErrorMessage } from "@/lib/api";
import { saveAuthSession } from "@/lib/auth-client";
import { callbackReturnPath, oauthErrorBackHref, oauthErrorMessage } from "@/lib/oauth";
import { oncePerKey } from "@/lib/oauth-once";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

function CallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const code = searchParams.get("code");
  const error = searchParams.get("error");
  const returnTo = callbackReturnPath(searchParams.get("returnTo"));
  const backHref = oauthErrorBackHref(returnTo);
  const [message, setMessage] = useState(error ? oauthErrorMessage(error) : "");

  useEffect(() => {
    if (error || !code) return;
    let cancelled = false;
    void oncePerKey(code, () => authApi.exchangeOAuth(code))
      .then((session) => {
        saveAuthSession(session);
        if (!cancelled) {
          router.replace(returnTo);
          router.refresh();
        }
      })
      .catch((err) => {
        if (!cancelled) setMessage(getApiErrorMessage(err, "로그인에 실패했습니다. 다시 시도해 주세요."));
      });
    return () => {
      cancelled = true;
    };
  }, [code, error, returnTo, router]);

  const failed = Boolean(error) || Boolean(message) || !code;
  if (!failed) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-canvas px-4 text-fg">
        <p className="text-sm text-fg-muted">로그인하는 중</p>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10 text-fg">
      <section className="w-full max-w-md rounded-xl border border-border-default bg-surface p-6 shadow-card">
        <h1 className="text-lg font-semibold">소셜 로그인</h1>
        <p className="mt-3 text-sm leading-relaxed text-fg-muted">
          {message || (error ? oauthErrorMessage(error) : "인증 코드가 없습니다.")}
        </p>
        <Link
          href={backHref}
          className="mt-5 inline-flex w-full items-center justify-center rounded-lg bg-primary px-3 py-2.5 text-sm font-semibold text-primary-fg hover:bg-primary-hover"
        >
          돌아가기
        </Link>
      </section>
    </main>
  );
}

export default function OAuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-canvas text-fg">
          <p className="text-sm text-fg-muted">로그인하는 중</p>
        </main>
      }
    >
      <CallbackContent />
    </Suspense>
  );
}
