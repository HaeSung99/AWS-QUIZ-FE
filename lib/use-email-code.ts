"use client";

import { getApiErrorMessage, type EmailCodeResponse, type EmailVerifyResponse } from "@/lib/api";
import { isAxiosError } from "axios";
import { useEffect, useState } from "react";

const SEND_CODE_COOLDOWN_SEC = 120;

export function formatDevCodeMessage(
  data: EmailCodeResponse | null | undefined,
  fallback = "인증코드 발송 완료",
): string {
  const base = data?.message ?? fallback;
  if (process.env.NODE_ENV === "development" && data?.devCode) {
    return `${base} (개발코드: ${data.devCode})`;
  }
  return base;
}

function readRetryAfterSeconds(err: unknown): number | null {
  if (!isAxiosError(err) || err.response?.status !== 429) return null;
  const matched = getApiErrorMessage(err).match(/약 (\d+)초/);
  if (!matched) return null;
  return Math.min(SEND_CODE_COOLDOWN_SEC, Math.max(1, Number(matched[1])));
}

export function useEmailCode(options: {
  send: (email: string) => Promise<EmailCodeResponse>;
  verify: (email: string, code: string) => Promise<EmailVerifyResponse>;
  verifySuccessMessage?: string;
}) {
  const [codeSent, setCodeSent] = useState(false);
  const [verified, setVerified] = useState(false);
  const [cooldownLeft, setCooldownLeft] = useState(0);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (cooldownLeft <= 0) return undefined;
    const id = window.setInterval(() => {
      setCooldownLeft((value) => (value <= 1 ? 0 : value - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldownLeft]);

  const reset = () => {
    setCodeSent(false);
    setVerified(false);
    setCooldownLeft(0);
    setMessage("");
    setError("");
  };

  const sendCode = async (email: string) => {
    setError("");
    setMessage("");
    setVerified(false);
    if (!email.trim()) {
      setError("이메일을 입력해주세요.");
      return;
    }
    setSending(true);
    try {
      const data = await options.send(email.trim());
      setCodeSent(true);
      setCooldownLeft(SEND_CODE_COOLDOWN_SEC);
      setMessage(formatDevCodeMessage(data));
    } catch (err) {
      const retry = readRetryAfterSeconds(err);
      if (retry) setCooldownLeft(retry);
      setError(getApiErrorMessage(err, "인증코드 발송 중 오류가 발생했습니다."));
    } finally {
      setSending(false);
    }
  };

  const verifyCode = async (email: string, code: string) => {
    setError("");
    setMessage("");
    if (!email.trim() || !code.trim()) {
      setError("인증코드를 입력해주세요.");
      return;
    }
    setVerifying(true);
    try {
      const data = await options.verify(email.trim(), code.trim());
      const ok = Boolean(data?.verified);
      setVerified(ok);
      setMessage(
        ok
          ? (options.verifySuccessMessage ?? "이메일 인증이 완료되었습니다.")
          : "이메일 인증에 실패했습니다.",
      );
    } catch (err) {
      setVerified(false);
      setError(getApiErrorMessage(err, "이메일 인증 중 오류가 발생했습니다."));
    } finally {
      setVerifying(false);
    }
  };

  return {
    codeSent,
    verified,
    cooldownLeft,
    sending,
    verifying,
    message,
    error,
    sendCode,
    verifyCode,
    reset,
    setError,
    setMessage,
  };
}
