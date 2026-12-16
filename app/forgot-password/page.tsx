"use client";

import { PasswordField } from "@/components/password-field";
import { authApi, getApiErrorMessage, isApiConfigured } from "@/lib/api";
import { PASSWORD_MIN_LENGTH, PASSWORD_RULE_TEXT, isPasswordLongEnough } from "@/lib/password";
import { useEmailCode } from "@/lib/use-email-code";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [resetting, setResetting] = useState(false);
  const emailCode = useEmailCode({
    send: (value) => authApi.sendPasswordResetCode(value),
    verify: (value, verificationCode) => authApi.verifyPasswordResetCode(value, verificationCode),
    verifySuccessMessage: "이메일 인증이 완료되었습니다. 새 비밀번호를 입력해주세요.",
  });

  const handleSendCode = async () => {
    if (!isApiConfigured()) {
      emailCode.setError("프론트 환경변수(.env) 설정을 확인해주세요.");
      return;
    }
    await emailCode.sendCode(email);
  };

  const handleVerifyCode = async () => {
    if (!isApiConfigured()) {
      emailCode.setError("프론트 환경변수(.env) 설정을 확인해주세요.");
      return;
    }
    await emailCode.verifyCode(email, code);
  };

  const handleResetPassword = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    emailCode.setMessage("");
    emailCode.setError("");
    if (!isApiConfigured()) {
      emailCode.setError("프론트 환경변수(.env) 설정을 확인해주세요.");
      return;
    }
    if (!emailCode.verified) {
      emailCode.setError("이메일 인증을 먼저 완료해주세요.");
      return;
    }
    if (!isPasswordLongEnough(newPassword)) {
      emailCode.setError(PASSWORD_RULE_TEXT);
      return;
    }
    setResetting(true);
    try {
      await authApi.resetPassword(email, newPassword);
      emailCode.setMessage("비밀번호를 재설정했습니다. 로그인 화면으로 이동합니다.");
      window.setTimeout(() => router.push("/login"), 700);
    } catch (err) {
      emailCode.setError(getApiErrorMessage(err, "비밀번호 재설정 중 오류가 발생했습니다."));
    } finally {
      setResetting(false);
    }
  };

  return (
    <main className="flex flex-1 items-center justify-center bg-canvas px-4 py-10 text-fg">
      <div className="w-full max-w-lg rounded-2xl border border-border-default bg-surface p-6 shadow-card">
        <h1 className="text-xl font-semibold text-fg">비밀번호 찾기</h1>
        <p className="mt-2 text-sm text-fg-muted">가입한 이메일로 인증 후 새 비밀번호를 설정합니다.</p>

        <div className="mt-6 flex flex-col gap-4">
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-fg-muted">이메일</span>
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                emailCode.reset();
              }}
              className="rounded-lg border border-border-strong bg-input px-3 py-2 text-fg outline-none focus:border-primary focus:ring-2 focus:ring-primary/40"
              required
            />
          </label>

          <button
            type="button"
            onClick={() => void handleSendCode()}
            disabled={emailCode.sending || emailCode.cooldownLeft > 0}
            className="rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm transition hover:bg-surface-hover disabled:opacity-50"
          >
            {emailCode.cooldownLeft > 0
              ? `재발송 (${emailCode.cooldownLeft}초)`
              : emailCode.sending
                ? "발송 중..."
                : "인증코드 발송"}
          </button>

          {emailCode.codeSent ? (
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
                disabled={emailCode.verifying}
                className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-fg transition hover:bg-primary-hover disabled:opacity-50"
              >
                {emailCode.verifying ? "확인 중..." : "인증코드 확인"}
              </button>
            </>
          ) : null}

          {emailCode.verified ? (
            <form onSubmit={handleResetPassword} className="flex flex-col gap-4">
              <PasswordField
                id="forgot-new-password"
                label="새 비밀번호"
                value={newPassword}
                onChange={setNewPassword}
                autoComplete="new-password"
                required
                minLength={PASSWORD_MIN_LENGTH}
              />
              <p className="text-xs text-fg-muted">{PASSWORD_RULE_TEXT}</p>
              <button
                type="submit"
                disabled={resetting}
                className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-fg transition hover:bg-primary-hover disabled:opacity-50"
              >
                {resetting ? "변경 중..." : "비밀번호 재설정"}
              </button>
            </form>
          ) : null}

          {emailCode.message ? <p className="text-sm text-success">{emailCode.message}</p> : null}
          {emailCode.error ? <p className="text-sm text-danger">{emailCode.error}</p> : null}

          <Link href="/login" className="text-sm text-primary-text hover:underline">
            로그인으로 돌아가기
          </Link>
        </div>
      </div>
    </main>
  );
}
