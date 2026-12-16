"use client";

import { ReviewDueCard } from "@/components/review-due-card";
import { AccountSection } from "./account-section";
import { LearningSection } from "./learning-section";
import { authApi, getApiErrorMessage, isApiConfigured, type UserProfile } from "@/lib/api";
import { getAccessToken, getRefreshToken, updateStoredUser } from "@/lib/auth-client";
import { normalizeCertificationCode } from "@/lib/certifications";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function MyPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      setError("");
      if (!isApiConfigured() || (!getAccessToken() && !getRefreshToken())) {
        setError("로그인이 필요합니다.");
        setLoading(false);
        return;
      }
      try {
        const { user } = await authApi.me();
        const normalized = {
          ...user,
          targetCertificationType: normalizeCertificationCode(user.targetCertificationType),
        };
        setProfile(normalized);
        updateStoredUser(normalized);
      } catch (err) {
        setError(getApiErrorMessage(err, "프로필 조회 중 오류가 발생했습니다."));
      } finally {
        setLoading(false);
      }
    };
    void fetchProfile();
  }, []);

  return (
    <main className="min-h-screen bg-canvas px-4 py-10 text-fg">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-fg-subtle">Account</p>
            <h1 className="mt-2 text-3xl font-semibold text-fg">마이페이지</h1>
            <p className="mt-2 text-sm text-fg-muted">목표 자격증과 계정·학습 기록을 관리합니다.</p>
          </div>
          <Link href="/" className="text-sm text-primary-text underline-offset-2 hover:underline">
            홈으로 돌아가기
          </Link>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-border-default bg-surface p-5 text-sm text-fg-muted shadow-card">
            계정 정보를 불러오는 중입니다.
          </div>
        ) : null}

        {profile ? (
          <section className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-border-default bg-surface p-5 shadow-card">
              <p className="text-xs text-fg-subtle">이메일</p>
              <p className="mt-2 font-medium text-fg">{profile.email}</p>
            </div>
            <div className="rounded-2xl border border-border-default bg-surface p-5 shadow-card">
              <p className="text-xs text-fg-subtle">이름 / 권한</p>
              <p className="mt-2 font-medium text-fg">
                {profile.name} · {profile.role}
              </p>
            </div>
            <div className="rounded-2xl border border-border-default bg-surface p-5 shadow-card">
              <p className="text-xs text-fg-subtle">완료 문제집</p>
              <p className="mt-2 font-medium text-fg">{profile.solvedWorkbookIds?.length ?? 0}개</p>
            </div>
          </section>
        ) : null}

        {profile ? <ReviewDueCard /> : null}

        {profile ? (
          <LearningSection profile={profile} />
        ) : null}

        {profile ? (
          <AccountSection
            profile={profile}
            onProfile={setProfile}
            onMessage={setMessage}
            onError={setError}
          />
        ) : null}

        {message ? <p className="text-sm text-success">{message}</p> : null}
        {error ? <p className="text-sm text-danger">{error}</p> : null}
      </div>
    </main>
  );
}
