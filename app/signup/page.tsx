"use client";

import { saveAuthSession } from "@/lib/auth-client";
import {
  authApi,
  getApiErrorMessage,
  isApiConfigured,
  isAuthStorageConfigured,
} from "@/lib/api";
import { isAxiosError } from "axios";
import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const SEND_CODE_COOLDOWN_SEC = 120;
const TARGET_CERT_NONE = "";
const AWS_CERTIFICATION_OPTIONS = [
  "SAA-C03",
  "CLF-C02",
  "DVA-C02",
  "SOA-C02",
  "SAP-C02",
  "DOP-C02",
  "SCS-C02",
  "ANS-C01",
  "MLS-C01",
  "DEA-C01",
  "AIF-C01",
] as const;
const AWS_CERTIFICATION_LABELS: Record<string, string> = {
  "": "정하지 않음",
  "SAA-C03": "SAA-C03 - Solutions Architect Associate",
  "CLF-C02": "CLF-C02 - Cloud Practitioner",
  "DVA-C02": "DVA-C02 - Developer Associate",
  "SOA-C02": "SOA-C02 - SysOps Administrator Associate",
  "SAP-C02": "SAP-C02 - Solutions Architect Professional",
  "DOP-C02": "DOP-C02 - DevOps Engineer Professional",
  "SCS-C02": "SCS-C02 - Security Specialty",
  "ANS-C01": "ANS-C01 - Advanced Networking Specialty",
  "MLS-C01": "MLS-C01 - Machine Learning Specialty",
  "DEA-C01": "DEA-C01 - Data Engineer Associate",
  "AIF-C01": "AIF-C01 - AI Practitioner",
};

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [targetCertificationType, setTargetCertificationType] = useState(TARGET_CERT_NONE);
  const [verificationCode, setVerificationCode] = useState("");
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [verificationMessage, setVerificationMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);
  const [verifyingCode, setVerifyingCode] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [agreePrivacy, setAgreePrivacy] = useState(false);
  const [sendCooldownLeft, setSendCooldownLeft] = useState(0);
  const cooldownActive = sendCooldownLeft > 0;

  useEffect(() => {
    if (!cooldownActive) return undefined;
    const id = window.setInterval(() => {
      setSendCooldownLeft((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldownActive]);

  const handleSendCode = async () => {
    setError("");
    setVerificationMessage("");
    setIsEmailVerified(false);

    if (!isApiConfigured()) {
      setError("프론트 환경변수(.env) 설정을 확인해주세요.");
      return;
    }
    if (!email.trim()) {
      setError("이메일을 먼저 입력해주세요.");
      return;
    }

    setSendingCode(true);
    try {
      const data = await authApi.sendEmailCode(email);
      setCodeSent(true);
      setSendCooldownLeft(SEND_CODE_COOLDOWN_SEC);
      setVerificationMessage(
        data?.devCode
          ? `${data?.message ?? "인증코드 발송 완료"} (개발코드: ${data.devCode})`
          : (data?.message ?? "인증코드 발송 완료"),
      );
    } catch (err) {
      if (isAxiosError(err) && err.response?.status === 429) {
        const message = getApiErrorMessage(err);
        const m = message.match(/약 (\d+)초/);
        if (m) {
          setSendCooldownLeft(
            Math.min(SEND_CODE_COOLDOWN_SEC, Math.max(1, parseInt(m[1], 10))),
          );
        }
      }
      setError(getApiErrorMessage(err, "인증코드 발송 중 오류가 발생했습니다."));
    } finally {
      setSendingCode(false);
    }
  };

  const handleVerifyCode = async () => {
    setError("");
    setVerificationMessage("");

    if (!isApiConfigured()) {
      setError("프론트 환경변수(.env) 설정을 확인해주세요.");
      return;
    }
    if (!email.trim()) {
      setError("이메일을 먼저 입력해주세요.");
      return;
    }
    if (!verificationCode.trim()) {
      setError("인증코드를 입력해주세요.");
      return;
    }

    setVerifyingCode(true);
    try {
      const data = await authApi.verifyEmailCode(email, verificationCode);
      setIsEmailVerified(Boolean(data?.verified));
      setVerificationMessage("이메일 인증이 완료되었습니다.");
    } catch (err) {
      setIsEmailVerified(false);
      setError(getApiErrorMessage(err, "이메일 인증 중 오류가 발생했습니다."));
    } finally {
      setVerifyingCode(false);
    }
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
    if (!isEmailVerified) {
      setError("이메일 인증을 먼저 완료해주세요.");
      setLoading(false);
      return;
    }
    if (!agreeTerms || !agreePrivacy) {
      setError("이용약관 및 개인정보 수집·이용에 동의해주세요.");
      setLoading(false);
      return;
    }

    try {
      const data = await authApi.signup({
        name,
        email,
        password,
        targetCertificationType: targetCertificationType || null,
      });
      saveAuthSession(data);
      router.push("/");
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
                  setIsEmailVerified(false);
                  setCodeSent(false);
                  setSendCooldownLeft(0);
                }}
                className="w-full rounded-xl border border-border-strong bg-input px-3 py-2.5 text-sm text-fg outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/40"
                required
              />
              <button
                type="button"
                onClick={handleSendCode}
                disabled={sendingCode || sendCooldownLeft > 0}
                className="min-w-[108px] shrink-0 whitespace-nowrap cursor-pointer rounded-xl border border-border-strong bg-surface px-3 py-2.5 text-sm transition hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-60"
              >
                {sendingCode
                  ? "발송 중..."
                  : sendCooldownLeft > 0
                    ? `${sendCooldownLeft}초 후 재발송`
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
                disabled={!codeSent}
                maxLength={6}
              />
              <button
                type="button"
                onClick={handleVerifyCode}
                disabled={!codeSent || verifyingCode || verificationCode.trim().length < 6}
                className="min-w-[108px] shrink-0 whitespace-nowrap cursor-pointer rounded-xl bg-primary px-3 py-2.5 text-sm font-medium text-primary-fg transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
              >
                {verifyingCode ? "확인 중..." : "인증 확인"}
              </button>
            </div>
          </div>

          {verificationMessage ? (
            <p className={`text-sm ${isEmailVerified ? "text-success" : "text-fg-muted"}`}>
              {verificationMessage}
            </p>
          ) : null}

          <div className="space-y-2">
            <label htmlFor="signup-password" className="text-xs font-medium text-fg-muted">비밀번호</label>
            <div className="relative">
              <input
                id="signup-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="비밀번호(6자 이상)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-border-strong bg-input px-3 py-2.5 pr-10 text-sm text-fg outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/40"
                required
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
          </div>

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
                  className="shrink-0 text-[11px] text-primary-text underline-offset-2 hover:underline"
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
                  className="shrink-0 text-[11px] text-primary-text underline-offset-2 hover:underline"
                >
                  자세히보기
                </Link>
              </div>
            </div>
          </div>

          {error ? <p className="text-sm text-danger">{error}</p> : null}

          <button
            type="submit"
            disabled={loading || !isEmailVerified || !agreeTerms || !agreePrivacy}
            className="cursor-pointer rounded-xl bg-primary px-3 py-2.5 text-sm font-semibold text-primary-fg transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "가입 중..." : "회원가입 완료"}
          </button>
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
