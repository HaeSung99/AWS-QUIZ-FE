"use client";

import { clearClientAuthStorage, getAccessToken, getRefreshToken } from "@/lib/auth-client";
import { authApi, isApiConfigured } from "@/lib/api";
import { useAuthSnapshot } from "@/lib/use-auth";
import Link from "next/link";
import { useRouter } from "next/navigation";

export function HeaderAuth() {
  const router = useRouter();
  const { isLoggedIn, isAdmin } = useAuthSnapshot();

  const handleLogout = () => {
    void (async () => {
      if (isApiConfigured() && (getAccessToken() || getRefreshToken())) {
        try {
          await authApi.logout();
        } catch {
          /* 로컬 세션은 항상 정리 */
        }
      }
      clearClientAuthStorage();
      router.push("/");
      router.refresh();
    })();
  };

  if (!isLoggedIn) {
    return (
      <>
        <Link
          href="/login"
          className="rounded-lg border border-border-strong px-2 py-1 text-xs text-fg-muted transition hover:border-primary hover:bg-surface-hover hover:text-fg sm:px-3 sm:py-1.5 sm:text-sm"
        >
          로그인
        </Link>
        <Link
          href="/signup"
          className="rounded-lg bg-primary px-2 py-1 text-xs font-medium text-primary-fg transition hover:bg-primary-hover sm:px-3 sm:py-1.5 sm:text-sm"
        >
          회원가입
        </Link>
      </>
    );
  }

  return (
    <>
      {isAdmin ? (
        <Link
          href="/admin"
          className="rounded-lg border border-ai bg-ai-soft px-2 py-1 text-xs font-medium text-ai transition hover:bg-ai/10 sm:px-3 sm:py-1.5 sm:text-sm"
        >
          Admin
        </Link>
      ) : null}
      <Link
        href="/mypage"
        className="rounded-lg border border-border-strong px-2 py-1 text-xs text-fg-muted transition hover:border-primary hover:bg-surface-hover hover:text-fg sm:px-3 sm:py-1.5 sm:text-sm"
      >
        마이페이지
      </Link>
      <button
        type="button"
        onClick={handleLogout}
        className="rounded-lg border border-danger/50 bg-danger-soft px-2 py-1 text-xs font-medium text-danger transition hover:bg-danger/10 sm:px-3 sm:py-1.5 sm:text-sm"
      >
        로그아웃
      </button>
    </>
  );
}
