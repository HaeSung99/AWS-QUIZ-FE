"use client";

import { PasswordField } from "@/components/password-field";
import { authApi, getApiErrorMessage, isApiConfigured, type UserProfile } from "@/lib/api";
import { updateStoredUser } from "@/lib/auth-client";
import {
  AWS_CERTIFICATION_LABELS,
  AWS_CERTIFICATION_OPTIONS,
  TARGET_CERT_NONE,
  certificationSelectValue,
  normalizeCertificationCode,
} from "@/lib/certifications";
import { accountPasswordState, oauthProviderLabel } from "@/lib/oauth";
import { PASSWORD_MIN_LENGTH, PASSWORD_RULE_TEXT, isPasswordLongEnough } from "@/lib/password";
import Link from "next/link";
import { FormEvent, useState } from "react";

const fieldClass =
  "w-full rounded-xl border border-border-strong bg-input px-3 py-2.5 pr-10 text-sm text-fg outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/40";

export function AccountSection({
  profile,
  onProfile,
  onMessage,
  onError,
}: {
  profile: UserProfile;
  onProfile: (user: UserProfile) => void;
  onMessage: (message: string) => void;
  onError: (message: string) => void;
}) {
  const [targetCertificationType, setTargetCertificationType] = useState(
    certificationSelectValue(profile.targetCertificationType),
  );
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [certSaving, setCertSaving] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const passwordState = accountPasswordState(profile);

  const handleSaveCertification = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onMessage("");
    onError("");
    if (!isApiConfigured()) {
      onError("로그인이 필요합니다.");
      return;
    }
    setCertSaving(true);
    try {
      const nextCert = normalizeCertificationCode(targetCertificationType);
      const { user } = await authApi.updateTargetCertification(nextCert);
      const normalized = {
        ...user,
        targetCertificationType: normalizeCertificationCode(user.targetCertificationType),
      };
      onProfile(normalized);
      setTargetCertificationType(certificationSelectValue(normalized.targetCertificationType));
      updateStoredUser(normalized);
      onMessage("목표 자격증을 저장했습니다.");
    } catch (err) {
      onError(getApiErrorMessage(err, "목표 자격증 저장 중 오류가 발생했습니다."));
    } finally {
      setCertSaving(false);
    }
  };

  const handleChangePassword = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onMessage("");
    onError("");
    if (!isApiConfigured()) {
      onError("로그인이 필요합니다.");
      return;
    }
    if (!isPasswordLongEnough(newPassword)) {
      onError(PASSWORD_RULE_TEXT);
      return;
    }
    setPasswordSaving(true);
    try {
      await authApi.changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      onMessage("비밀번호를 변경했습니다.");
    } catch (err) {
      onError(getApiErrorMessage(err, "비밀번호 변경 중 오류가 발생했습니다."));
    } finally {
      setPasswordSaving(false);
    }
  };

  return (
    <section className="grid gap-6 md:grid-cols-2">
      <form
        onSubmit={handleSaveCertification}
        className="rounded-2xl border border-border-default bg-surface p-5 shadow-card"
      >
        <h2 className="text-lg font-semibold text-fg">목표 자격증</h2>
        <p className="mt-1 text-sm text-fg-muted">오늘의 문제는 이 자격증을 기준으로 제공됩니다.</p>
        <select
          value={targetCertificationType}
          onChange={(e) => setTargetCertificationType(e.target.value)}
          className="mt-4 w-full rounded-xl border border-border-strong bg-input px-3 py-2.5 text-sm text-fg outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/40"
        >
          <option value={TARGET_CERT_NONE}>{AWS_CERTIFICATION_LABELS[TARGET_CERT_NONE]}</option>
          {AWS_CERTIFICATION_OPTIONS.map((cert) => (
            <option key={cert} value={cert}>
              {AWS_CERTIFICATION_LABELS[cert]}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={certSaving}
          className="mt-4 w-full rounded-xl bg-primary px-3 py-2.5 text-sm font-semibold text-primary-fg transition hover:bg-primary-hover disabled:opacity-60"
        >
          {certSaving ? "저장 중..." : "목표 자격증 저장"}
        </button>
      </form>

      <form
        onSubmit={handleChangePassword}
        className="rounded-2xl border border-border-default bg-surface p-5 shadow-card"
      >
        <h2 className="text-lg font-semibold text-fg">비밀번호 변경</h2>
        {!passwordState.showChangeForm ? (
          <div className="mt-3 text-sm leading-relaxed text-fg-muted">
            <p>비밀번호가 설정되어 있지 않습니다.</p>
            {passwordState.providers.length > 0 ? (
              <p className="mt-2">
                연결된 계정: {passwordState.providers.map((provider) => oauthProviderLabel(provider)).join(", ")}
              </p>
            ) : null}
            {passwordState.suggestReset ? (
              <Link href="/forgot-password" className="mt-3 inline-flex text-sm text-primary-text underline-offset-2 hover:underline">
                등록된 이메일로 비밀번호를 설정할 수 있습니다.
              </Link>
            ) : null}
          </div>
        ) : (
          <>
        <p className="mt-1 text-sm text-fg-muted">현재 비밀번호 확인 후 새 비밀번호로 변경합니다.</p>
        <div className="mt-4 flex flex-col gap-3">
          <PasswordField
            id="mypage-current-password"
            label="현재 비밀번호"
            value={currentPassword}
            onChange={setCurrentPassword}
            autoComplete="current-password"
            placeholder="현재 비밀번호"
            required
            inputClassName={fieldClass}
          />
          <PasswordField
            id="mypage-new-password"
            label="새 비밀번호"
            value={newPassword}
            onChange={setNewPassword}
            autoComplete="new-password"
            placeholder="새 비밀번호"
            minLength={PASSWORD_MIN_LENGTH}
            required
            inputClassName={fieldClass}
          />
          <p className="text-xs text-fg-muted">{PASSWORD_RULE_TEXT}</p>
        </div>
        <button
          type="submit"
          disabled={passwordSaving}
          className="mt-4 w-full rounded-xl bg-primary px-3 py-2.5 text-sm font-semibold text-primary-fg transition hover:bg-primary-hover disabled:opacity-60"
        >
          {passwordSaving ? "변경 중..." : "비밀번호 변경"}
        </button>
          </>
        )}
      </form>
    </section>
  );
}
