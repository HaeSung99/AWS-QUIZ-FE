"use client";

import {
  AUTH_STORAGE_CHANGED_EVENT,
  clearClientAuthStorage,
  getAccessToken,
  getRefreshToken,
} from "@/lib/auth-client";
import { authApi } from "@/lib/api";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";

const ACCESS_TOKEN_KEY = process.env.NEXT_PUBLIC_AUTH_TOKEN_KEY;
const AUTH_USER_KEY = process.env.NEXT_PUBLIC_AUTH_USER_KEY;
import { isApiConfigured } from "@/lib/api";
type AuthSnapshot = { isLoggedIn: boolean; isAdmin: boolean };
const LOGGED_OUT_SNAPSHOT: AuthSnapshot = { isLoggedIn: false, isAdmin: false };
let cachedSnapshotKey = "";
let cachedSnapshot: AuthSnapshot = LOGGED_OUT_SNAPSHOT;

function getClientSnapshot(): AuthSnapshot {
  if (typeof window === "undefined" || !ACCESS_TOKEN_KEY || !AUTH_USER_KEY) {
    return LOGGED_OUT_SNAPSHOT;
  }

  const token = localStorage.getItem(ACCESS_TOKEN_KEY);
  const refreshToken = getRefreshToken();
  const userRaw = localStorage.getItem(AUTH_USER_KEY);
  let isAdmin = false;

  if (userRaw) {
    try {
      isAdmin = JSON.parse(userRaw)?.role === "admin";
    } catch {
      isAdmin = false;
    }
  }

  const snapshotKey = `${token ?? ""}|${refreshToken ?? ""}|${isAdmin ? "admin" : "user"}`;
  if (snapshotKey === cachedSnapshotKey) {
    return cachedSnapshot;
  }

  cachedSnapshotKey = snapshotKey;
  cachedSnapshot = { isLoggedIn: Boolean(token || refreshToken), isAdmin };
  return cachedSnapshot;
}

function subscribeToAuthStore(onStoreChange: () => void) {
  if (typeof window === "undefined") {
    return () => {};
  }

  window.addEventListener("storage", onStoreChange);
  window.addEventListener(AUTH_STORAGE_CHANGED_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(AUTH_STORAGE_CHANGED_EVENT, onStoreChange);
  };
}

export function HeaderAuth() {
  const router = useRouter();
  usePathname();

  const { isLoggedIn, isAdmin } = useSyncExternalStore(
    subscribeToAuthStore,
    getClientSnapshot,
    () => LOGGED_OUT_SNAPSHOT,
  );

  const handleLogout = () => {
    if (!ACCESS_TOKEN_KEY || !AUTH_USER_KEY) {
      return;
    }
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
