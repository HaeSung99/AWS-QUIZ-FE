"use client";

import { PasswordField } from "@/components/password-field";
import { SocialLoginButtons } from "@/components/social-login-buttons";
import { saveAuthSession } from "@/lib/auth-client";
import { authApi, getApiErrorMessage, isApiConfigured, isAuthStorageConfigured } from "@/lib/api";
import {
  AWS_CERTIFICATION_LABELS,
  AWS_CERTIFICATION_OPTIONS,
  TARGET_CERT_NONE,
  normalizeCertificationCode,
} from "@/lib/certifications";
import { guestStartHref, pathAfterAuth } from "@/lib/guest-quiz";
import { PASSWORD_MIN_LENGTH, PASSWORD_RULE_TEXT, isPasswordLongEnough } from "@/lib/password";
import { safeReturnPath } from "@/lib/return-to";
import { signupHasSession } from "@/lib/signup-session";
import { useEmailCode } from "@/lib/use-email-code";
import Link from "next/link";
import { FormEvent, Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function SignupPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = safeReturnPath(searchParams.get("returnTo"));
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [targetCertificationType, setTargetCertificationType] = useState(TARGET_CERT_NONE);
  const [verificationCode, setVerificationCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [agreePrivacy, setAgreePrivacy] = useState(false);
  const emailCode = useEmailCode({
    send: (value) => authApi.sendEmailCode(value),
    verify: (value, code) => authApi.verifyEmailCode(value, code),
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
    await emailCode.verifyCode(email, verificationCode);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (!isAuthStorageConfigured()) {
      setError("프론트 환경변수(.env) 설정을 확인해주세요.");
      setLoading(false);
      return;
    }
    if (!emailCode.verified) {
      setError("이메일 인증을 먼저 완료해주세요.");
      setLoading(false);
      return;
    }
    if (!agreeTerms || !agreePrivacy) {
      setError("이용약관 및 개인정보 수집·이용에 동의해주세요.");
      setLoading(false);
      return;
    }
    if (!isPasswordLongEnough(password)) {
      setError(PASSWORD_RULE_TEXT);
      setLoading(false);
      return;
    }

    try {
      const data = await authApi.signup({
        name,
        email,
        password,
        targetCertificationType: normalizeCertificationCode(targetCertificationType),
      });
      const destination = pathAfterAuth(returnTo);
      let session = data;
      if (!signupHasSession(data)) {
        try {
          session = await authApi.login({ email, password });
        } catch {
          router.replace(`${guestStartHref(destination)}&notice=login`);
          return;
        }
      }
      if (!signupHasSession(session)) {
        router.replace(`${guestStartHref(destination)}&notice=login`);
        return;
      }
      saveAuthSession(session);
      router.replace(destination);
      router.refresh();
    } catch (err) {
      setError(getApiErrorMessage(err, "회원가입 중 오류가 발생했습니다."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10 text-fg">
      <div className="w-full max-w-lg rounded-2xl border border-border-default bg-surface p-6 shadow-elevated sm:p-8">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-fg-subtle">AWS Quiz KR</p>
            <h1 className="mt-2 text-2xl font-semibold text-fg">회원가입</h1>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
          <div className="space-y-2">
            <label htmlFor="signup-name" className="text-xs font-medium text-fg-muted">이름</label>
            <input
              id="signup-name"
              type="text"
              autoComplete="name"
              placeholder="이름"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-border-strong bg-input px-3 py-2.5 text-sm text-fg outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/40"
              required
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="signup-email" className="text-xs font-medium text-fg-muted">이메일</label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                placeholder="이메일"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  emailCode.reset();
                }}
                className="w-full rounded-xl border border-border-strong bg-input px-3 py-2.5 text-sm text-fg outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/40"
                required
              />
              <button
                type="button"
                onClick={() => void handleSendCode()}
                disabled={emailCode.sending || emailCode.cooldownLeft > 0}
                className="min-w-[108px] shrink-0 whitespace-nowrap cursor-pointer rounded-xl border border-border-strong bg-surface px-3 py-2.5 text-sm transition hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-60"
              >
                {emailCode.sending
                  ? "발송 중..."
                  : emailCode.cooldownLeft > 0
                    ? `${emailCode.cooldownLeft}초 후 재발송`
                    : "코드 발송"}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="signup-code" className="text-xs font-medium text-fg-muted">인증코드</label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="signup-code"
                type="text"
                autoComplete="one-time-code"
                placeholder="인증코드 6자리"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value)}
                className="w-full rounded-xl border border-border-strong bg-input px-3 py-2.5 text-sm text-fg outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/40 disabled:opacity-50"
                disabled={!emailCode.codeSent}
                maxLength={6}
              />
              <button
                type="button"
                onClick={() => void handleVerifyCode()}
                disabled={!emailCode.codeSent || emailCode.verifying || verificationCode.trim().length < 6}
                className="min-w-[108px] shrink-0 whitespace-nowrap cursor-pointer rounded-xl bg-primary px-3 py-2.5 text-sm font-medium text-primary-fg transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
              >
                {emailCode.verifying ? "확인 중..." : "인증 확인"}
              </button>
            </div>
          </div>

          {emailCode.message ? (
            <p className={`text-sm ${emailCode.verified ? "text-success" : "text-fg-muted"}`}>
              {emailCode.message}
            </p>
          ) : null}
          {emailCode.error ? <p className="text-sm text-danger">{emailCode.error}</p> : null}

          <PasswordField
            id="signup-password"
            label="비밀번호"
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
            placeholder="비밀번호"
            required
            minLength={PASSWORD_MIN_LENGTH}
            inputClassName="w-full rounded-xl border border-border-strong bg-input px-3 py-2.5 pr-10 text-sm text-fg outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/40"
          />
          <p className="text-xs text-fg-muted">{PASSWORD_RULE_TEXT}</p>

          <div className="space-y-2">
            <label htmlFor="signup-cert" className="text-xs font-medium text-fg-muted">준비 중인 AWS 자격증</label>
            <select
              id="signup-cert"
              value={targetCertificationType}
              onChange={(e) => setTargetCertificationType(e.target.value)}
              className="w-full rounded-xl border border-border-strong bg-input px-3 py-2.5 text-sm text-fg outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/40"
            >
              <option value={TARGET_CERT_NONE}>{AWS_CERTIFICATION_LABELS[TARGET_CERT_NONE]}</option>
              {AWS_CERTIFICATION_OPTIONS.map((cert) => (
                <option key={cert} value={cert}>
                  {AWS_CERTIFICATION_LABELS[cert]}
                </option>
              ))}
            </select>
            <p className="text-xs text-fg-subtle">
              선택하지 않아도 가입할 수 있으며, 마이페이지에서 나중에 변경할 수 있습니다.
            </p>
          </div>

          <div className="rounded-xl border border-border-default bg-surface-2 p-3 text-xs text-fg-muted">
            <p className="font-medium text-fg">개인정보 수집·이용 안내</p>
            <p className="mt-1 leading-relaxed text-fg-muted">
              수집항목: 이름, 이메일, 비밀번호(암호화), 서비스 이용기록(문제풀이/정오답/접속로그).
              수집목적: 회원 식별, 로그인/인증, 서비스 제공, 통계 분석 및 사이트 기능 개선.
              보관기간: 회원 탈퇴 시까지(관계 법령에 따라 일부 정보는 별도 보관될 수 있음).
            </p>
            <div className="mt-3 flex flex-col gap-2">
              <div className="flex items-start justify-between gap-3 rounded-lg border border-border-default bg-surface px-2.5 py-2">
                <label className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>[필수] 이용약관에 동의합니다.</span>
                </label>
                <Link
                  href="/terms"
                  target="_blank"
                  className="shrink-0 text-xs text-primary-text underline-offset-2 hover:underline"
                >
                  자세히보기
                </Link>
              </div>
              <div className="flex items-start justify-between gap-3 rounded-lg border border-border-default bg-surface px-2.5 py-2">
                <label className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    checked={agreePrivacy}
                    onChange={(e) => setAgreePrivacy(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>[필수] 개인정보 수집·이용에 동의합니다.</span>
                </label>
                <Link
                  href="/privacy"
                  target="_blank"
                  className="shrink-0 text-xs text-primary-text underline-offset-2 hover:underline"
                >
                  자세히보기
                </Link>
              </div>
            </div>
          </div>

          {error ? <p className="text-sm text-danger">{error}</p> : null}

          <button
            type="submit"
            disabled={loading || !emailCode.verified || !agreeTerms || !agreePrivacy}
            className="cursor-pointer rounded-xl bg-primary px-3 py-2.5 text-sm font-semibold text-primary-fg transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "가입 중..." : "회원가입 완료"}
          </button>
          <SocialLoginButtons returnTo={returnTo} />
        </form>

        <div className="mt-6 flex items-center justify-between text-sm">
          <Link href="/login" className="text-primary-text underline-offset-2 hover:underline">
            로그인으로 이동
          </Link>
          <Link href="/" className="text-primary-text underline-offset-2 hover:underline">
            메인으로
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-canvas px-4 text-fg">
          <p className="text-sm text-fg-muted">확인 중</p>
        </main>
      }
    >
      <SignupPageContent />
    </Suspense>
  );
}
