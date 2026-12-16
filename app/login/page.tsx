"use client";

import { PasswordField } from "@/components/password-field";
import { saveAuthSession } from "@/lib/auth-client";
import { authApi, getApiErrorMessage, isAuthStorageConfigured } from "@/lib/api";
import { safeReturnPath } from "@/lib/return-to";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = safeReturnPath(searchParams.get("returnTo"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (!isAuthStorageConfigured()) {
      setError("프론트 환경변수(.env) 설정을 확인해주세요.");
      setLoading(false);
      return;
    }

    try {
      const data = await authApi.login({ email, password });
      saveAuthSession(data);
      router.push(returnTo ?? "/");
      router.refresh();
    } catch (err) {
      setError(getApiErrorMessage(err, "로그인 중 오류가 발생했습니다."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex flex-1 items-center justify-center bg-canvas px-4 py-10 text-fg">
      <div className="w-full max-w-md rounded-xl border border-border-default bg-surface p-6 shadow-card">
        <h1 className="text-lg font-semibold text-fg">로그인</h1>
        {returnTo && (
          <p className="mt-2 text-sm text-primary-text">
            로그인하면 원래 페이지로 돌아갑니다.
          </p>
        )}
        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3">
          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-fg-muted mb-1">
              이메일
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="이메일"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-border-strong bg-input px-3 py-2 text-sm text-fg outline-none focus:border-primary focus:ring-2 focus:ring-primary/40"
              required
            />
          </div>
          <PasswordField
            id="login-password"
            label="비밀번호"
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
            placeholder="비밀번호"
            required
          />
          {error ? <p className="text-sm text-danger">{error}</p> : null}
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-fg transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "로그인 중..." : "로그인"}
          </button>
        </form>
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
