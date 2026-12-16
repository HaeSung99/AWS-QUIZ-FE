"use client";

import { PasswordField } from "@/components/password-field";
import { saveAuthSession } from "@/lib/auth-client";
import { authApi, getApiErrorMessage, isAuthStorageConfigured } from "@/lib/api";
import { pathAfterAuth } from "@/lib/guest-quiz";
import { isAxiosError } from "axios";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export function LoginForm({
  returnTo,
  replace = false,
  idPrefix = "login",
  showForgotLink = true,
}: {
  returnTo: string | null;
  replace?: boolean;
  idPrefix?: string;
  showForgotLink?: boolean;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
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
      const destination = pathAfterAuth(returnTo);
      if (replace) router.replace(destination);
      else router.push(destination);
      router.refresh();
    } catch (err) {
      if (isAxiosError(err) && err.response?.status === 429) {
        setError(getApiErrorMessage(err, "로그인 시도가 너무 많습니다. 잠시 후 다시 시도해 주세요."));
      } else {
        setError(getApiErrorMessage(err, "로그인 중 오류가 발생했습니다."));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="mt-4 flex flex-col gap-3">
      <div>
        <label htmlFor={`${idPrefix}-email`} className="mb-1 block text-xs font-medium text-fg-muted">
          이메일
        </label>
        <input
          id={`${idPrefix}-email`}
          type="email"
          autoComplete="email"
          placeholder="이메일"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="w-full rounded-lg border border-border-strong bg-input px-3 py-2 text-sm text-fg outline-none focus:border-primary focus:ring-2 focus:ring-primary/40"
          required
        />
      </div>
      <PasswordField
        id={`${idPrefix}-password`}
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
      {showForgotLink ? (
        <Link href="/forgot-password" className="text-sm text-primary-text hover:underline">
          비밀번호 찾기
        </Link>
      ) : null}
    </form>
  );
}
