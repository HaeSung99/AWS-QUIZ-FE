"use client";

import Link from "next/link";
import { authApi, getApiErrorMessage, isApiConfigured } from "@/lib/api";
import { isAxiosError } from "axios";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const SEND_CODE_COOLDOWN_SEC = 120;

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [verified, setVerified] = useState(false);
  const [sendCooldownLeft, setSendCooldownLeft] = useState(0);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (sendCooldownLeft <= 0) return undefined;
    const id = window.setInterval(() => {
      setSendCooldownLeft((value) => (value <= 1 ? 0 : value - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [sendCooldownLeft]);

  const handleSendCode = async () => {
    setMessage("");
    setError("");
    setVerified(false);

    if (!isApiConfigured()) {
      setError("프론트 환경변수(.env) 설정을 확인해주세요.");
      return;
    }
    if (!email.trim()) {
      setError("가입한 이메일을 입력해주세요.");
      return;
    }

    setSending(true);
    try {
      const data = await authApi.sendPasswordResetCode(email);
      setCodeSent(true);
      setSendCooldownLeft(SEND_CODE_COOLDOWN_SEC);
      setMessage(
        data?.devCode
          ? `${data?.message ?? "인증코드 발송 완료"} (개발코드: ${data.devCode})`
          : (data?.message ?? "인증코드 발송 완료"),
      );
    } catch (err) {
      if (isAxiosError(err) && err.response?.status === 429) {
        const msg = getApiErrorMessage(err);
        const matched = msg.match(/약 (\d+)초/);
        if (matched) {
          setSendCooldownLeft(Math.min(SEND_CODE_COOLDOWN_SEC, Number(matched[1])));
        }
      }
      setError(getApiErrorMessage(err, "인증코드 발송 중 오류가 발생했습니다."));
    } finally {
      setSending(false);
    }
  };

  const handleVerifyCode = async () => {
    setMessage("");
    setError("");

    if (!isApiConfigured()) {
      setError("프론트 환경변수(.env) 설정을 확인해주세요.");
      return;
    }
    if (!code.trim()) {
      setError("인증코드를 입력해주세요.");
      return;
    }

    setVerifying(true);
    try {
      const data = await authApi.verifyPasswordResetCode(email, code);
      setVerified(Boolean(data?.verified));
      setMessage("이메일 인증이 완료되었습니다. 새 비밀번호를 입력해주세요.");
    } catch (err) {
      setVerified(false);
      setError(getApiErrorMessage(err, "인증코드 확인 중 오류가 발생했습니다."));
    } finally {
      setVerifying(false);
    }
  };

  const handleResetPassword = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage("");
    setError("");

    if (!isApiConfigured()) {
      setError("프론트 환경변수(.env) 설정을 확인해주세요.");
      return;
    }
    if (!verified) {
      setError("이메일 인증을 먼저 완료해주세요.");
      return;
    }

    setResetting(true);
    try {
      await authApi.resetPassword(email, newPassword);
      setMessage("비밀번호를 재설정했습니다. 로그인 화면으로 이동합니다.");
      window.setTimeout(() => router.push("/login"), 700);
    } catch (err) {
      setError(getApiErrorMessage(err, "비밀번호 재설정 중 오류가 발생했습니다."));
    } finally {
      setResetting(false);
    }
  };

  return (
    <main className="flex flex-1 items-center justify-center bg-canvas px-4 py-10 text-fg">
      <div className="w-full max-w-lg rounded-2xl border border-border-default bg-surface p-6 shadow-card">
        <h1 className="text-xl font-semibold text-fg">비밀번호 찾기</h1>
        <p className="mt-2 text-sm text-fg-muted">
          가입한 이메일로 인증 후 새 비밀번호를 설정합니다.
        </p>

        <div className="mt-6 flex flex-col gap-4">
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-fg-muted">이메일</span>
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-lg border border-border-strong bg-input px-3 py-2 text-fg outline-none focus:border-primary focus:ring-2 focus:ring-primary/40"
              required
            />
          </label>

          <button
            type="button"
            onClick={() => void handleSendCode()}
            disabled={sending || sendCooldownLeft > 0}
            className="rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm transition hover:bg-surface-hover disabled:opacity-50"
          >
            {sendCooldownLeft > 0
              ? `재발송 (${sendCooldownLeft}초)`
              : sending
                ? "발송 중..."
                : "인증코드 발송"}
          </button>

          {codeSent ? (
            <>
              <label className="flex flex-col gap-1 text-sm">
                <span className="text-fg-muted">인증코드</span>
                <input
                  type="text"
                  autoComplete="one-time-code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="rounded-lg border border-border-strong bg-input px-3 py-2 text-fg outline-none focus:border-primary focus:ring-2 focus:ring-primary/40"
                />
              </label>
              <button
                type="button"
                onClick={() => void handleVerifyCode()}
                disabled={verifying}
                className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-fg transition hover:bg-primary-hover disabled:opacity-50"
              >
                {verifying ? "확인 중..." : "인증코드 확인"}
              </button>
            </>
          ) : null}

          {verified ? (
            <form onSubmit={handleResetPassword} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1 text-sm">
                <span className="text-fg-muted">새 비밀번호</span>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full rounded-lg border border-border-strong bg-input px-3 py-2 pr-10 text-fg outline-none focus:border-primary focus:ring-2 focus:ring-primary/40"
                    required
                    minLength={8}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-fg-muted hover:text-fg"
                    aria-label={showPassword ? "비밀번호 숨기기" : "비밀번호 표시"}
                  >
                    {showPassword ? (
                      <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M3.28 2.22a.75.75 0 00-1.06 1.06l14.5 14.5a.75.75 0 101.06-1.06l-1.745-1.745a10.029 10.029 0 003.3-4.38 1.651 1.651 0 000-1.185A10.004 10.004 0 009.999 3a9.956 9.956 0 00-4.744 1.194L3.28 2.22zM7.752 6.69l1.092 1.092a2.5 2.5 0 013.374 3.373l1.091 1.092a4 4 0 00-5.557-5.557z" clipRule="evenodd" />
                        <path d="M10.748 13.93l2.523 2.523a9.987 9.987 0 01-3.27.547c-4.258 0-7.894-2.66-9.337-6.41a1.651 1.651 0 010-1.186A10.007 10.007 0 012.839 6.02L6.07 9.252a4 4 0 004.678 4.678z" />
                      </svg>
                    ) : (
                      <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M10 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z" />
                        <path fillRule="evenodd" d="M.664 10.59a1.651 1.651 0 010-1.186A10.004 10.004 0 0110 3c4.257 0 7.893 2.66 9.336 6.41.147.381.146.804 0 1.186A10.004 10.004 0 0110 17c-4.257 0-7.893-2.66-9.336-6.41zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                      </svg>
                    )}
                  </button>
                </div>
              </label>
              <button
                type="submit"
                disabled={resetting}
                className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-fg transition hover:bg-primary-hover disabled:opacity-50"
              >
                {resetting ? "변경 중..." : "비밀번호 재설정"}
              </button>
            </form>
          ) : null}

          {message ? <p className="text-sm text-success">{message}</p> : null}
          {error ? <p className="text-sm text-danger">{error}</p> : null}

          <Link href="/login" className="text-sm text-primary-text hover:underline">
            로그인으로 돌아가기
          </Link>
        </div>
      </div>
    </main>
  );
}
