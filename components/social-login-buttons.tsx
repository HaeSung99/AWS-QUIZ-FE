"use client";

import { authApi } from "@/lib/api";
import { API_BASE_URL } from "@/lib/api/config";
import { oauthStartUrl } from "@/lib/oauth";
import { useEffect, useState } from "react";

type Providers = { google: boolean; kakao: boolean };

function KakaoIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path
        fill="currentColor"
        d="M9 1.4C4.7 1.4 1.2 4.1 1.2 7.45c0 2.14 1.42 4.02 3.56 5.08l-.9 3.32a.4.4 0 0 0 .58.46l3.86-2.55c.23.02.46.04.7.04 4.3 0 7.8-2.7 7.8-6.05S13.3 1.4 9 1.4z"
      />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.9c1.7-1.57 2.7-3.88 2.7-6.62z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.9-2.26c-.81.54-1.84.86-3.06.86-2.35 0-4.34-1.59-5.05-3.72H.96v2.33A9 9 0 0 0 9 18z"
      />
      <path
        fill="#FBBC05"
        d="M3.95 10.7A5.4 5.4 0 0 1 3.66 9c0-.59.1-1.16.29-1.7V4.97H.96A9 9 0 0 0 0 9c0 1.45.35 2.82.96 4.03l2.99-2.33z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 0 0 .96 4.97l2.99 2.33C4.66 5.17 6.65 3.58 9 3.58z"
      />
    </svg>
  );
}

export function SocialLoginButtons({ returnTo }: { returnTo: string | null }) {
  const mockBoth = process.env.NEXT_PUBLIC_MOCK_API === "true";
  const [providers, setProviders] = useState<Providers | null>(
    mockBoth ? { google: true, kakao: true } : null,
  );

  useEffect(() => {
    if (mockBoth || !API_BASE_URL) return;
    let cancelled = false;
    void authApi
      .oauthProviders()
      .then((data) => {
        if (!cancelled) setProviders({ google: Boolean(data.google), kakao: Boolean(data.kakao) });
      })
      .catch(() => {
        if (!cancelled) setProviders({ google: false, kakao: false });
      });
    return () => {
      cancelled = true;
    };
  }, [mockBoth]);

  if (!API_BASE_URL || !providers || (!providers.google && !providers.kakao)) return null;

  const buttonClass =
    "inline-flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50";

  return (
    <div className="mt-4">
      <div className="flex items-center gap-3 text-xs text-fg-subtle">
        <span className="h-px flex-1 bg-border-default" />
        또는
        <span className="h-px flex-1 bg-border-default" />
      </div>
      <div className="mt-4 flex flex-col gap-2">
        {providers.kakao ? (
          <a
            href={oauthStartUrl(API_BASE_URL, "kakao", returnTo)}
            className={`${buttonClass} bg-[#FEE500] text-[#191919] hover:brightness-95`}
          >
            <KakaoIcon />
            카카오로 계속하기
          </a>
        ) : null}
        {providers.google ? (
          <a
            href={oauthStartUrl(API_BASE_URL, "google", returnTo)}
            className={`${buttonClass} border border-border-strong bg-white text-[#1f1f1f] hover:bg-neutral-50 dark:bg-surface dark:text-fg dark:hover:bg-surface-hover`}
          >
            <GoogleIcon />
            Google로 계속하기
          </a>
        ) : null}
      </div>
    </div>
  );
}
