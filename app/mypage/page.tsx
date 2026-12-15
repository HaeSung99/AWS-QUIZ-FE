"use client";

import {
  authApi,
  isApiConfigured,
  publicApi,
  userApi,
  getApiErrorMessage,
  type LearningStats,
  type UserProfile,
  type WorkbookBrief,
  type WorkbookReview,
  type WorkbookAccuracy as WorkbookAccuracyRow,
} from "@/lib/api";
import { WorkbookReviewItems } from "@/components/workbook-review-items";
import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { AUTH_USER_KEY, getAccessToken, getRefreshToken, notifyAuthStorageChanged } from "@/lib/auth-client";
const TARGET_CERT_NONE = "";
const AWS_CERTIFICATION_OPTIONS = [
  "AWS SAA-C03",
  "AWS CLF-C02",
  "AWS DVA-C02",
  "AWS SOA-C02",
  "AWS SAP-C02",
  "AWS DOP-C02",
  "AWS SCS-C02",
  "AWS ANS-C01",
  "AWS MLS-C01",
  "AWS DEA-C01",
  "AWS AIF-C01",
] as const;
const AWS_CERTIFICATION_LABELS: Record<string, string> = {
  "": "정하지 않음",
  "AWS SAA-C03": "SAA-C03 - Solutions Architect Associate",
  "AWS CLF-C02": "CLF-C02 - Cloud Practitioner",
  "AWS DVA-C02": "DVA-C02 - Developer Associate",
  "AWS SOA-C02": "SOA-C02 - SysOps Administrator Associate",
  "AWS SAP-C02": "SAP-C02 - Solutions Architect Professional",
  "AWS DOP-C02": "DOP-C02 - DevOps Engineer Professional",
  "AWS SCS-C02": "SCS-C02 - Security Specialty",
  "AWS ANS-C01": "ANS-C01 - Advanced Networking Specialty",
  "AWS MLS-C01": "MLS-C01 - Machine Learning Specialty",
  "AWS DEA-C01": "DEA-C01 - Data Engineer Associate",
  "AWS AIF-C01": "AIF-C01 - AI Practitioner",
};

export default function MyPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [targetCertificationType, setTargetCertificationType] = useState(TARGET_CERT_NONE);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [loading, setLoading] = useState(true);
  const [certSaving, setCertSaving] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [learningStats, setLearningStats] = useState<LearningStats | null>(
    null,
  );
  const [extrasLoading, setExtrasLoading] = useState(false);
  const [publicWorkbooks, setPublicWorkbooks] = useState<WorkbookBrief[]>([]);
  const [crowdAccuracy, setCrowdAccuracy] = useState<
    Record<string, WorkbookAccuracyRow>
  >({});
  const [reviewWorkbookId, setReviewWorkbookId] = useState<string | null>(null);
  const [reviewData, setReviewData] = useState<WorkbookReview | null>(
    null,
  );
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewModalError, setReviewModalError] = useState<string | null>(
    null,
  );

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
        setProfile(user);
        setTargetCertificationType(user.targetCertificationType ?? TARGET_CERT_NONE);
        if (AUTH_USER_KEY) {
          localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
        }
      } catch (err) {
        setError(getApiErrorMessage(err, "프로필 조회 중 오류가 발생했습니다."));
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const profileId = profile?.id;

  useEffect(() => {
    if (!isApiConfigured() || profileId == null) return;
    let cancelled = false;

    void (async () => {
      setExtrasLoading(true);
      try {
        const [statsRes, wbRes, accRes] = await Promise.all([
          userApi.getLearningStats(),
          publicApi.getWorkbooks(),
          publicApi.getWorkbookAccuracy(),
        ]);
        if (cancelled) return;
        setLearningStats(statsRes);
        setPublicWorkbooks(
          Array.isArray(wbRes)
            ? wbRes.map((w) => ({
                id: w.id,
                title: w.title,
                certificationType: w.certificationType,
              }))
            : [],
        );

        const accMap: Record<string, WorkbookAccuracyRow> = {};
        for (const r of Array.isArray(accRes) ? accRes : []) {
          accMap[r.workbookId] = r;
        }
        setCrowdAccuracy(accMap);
      } catch {
        if (!cancelled) {
          setLearningStats({
            overall: { totalCount: 0, correctCount: 0, accuracy: null },
            workbooks: [],
          });
          setPublicWorkbooks([]);
          setCrowdAccuracy({});
        }
      } finally {
        if (!cancelled) setExtrasLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [profileId]);

  const solvedRows = useMemo(() => {
    const ids = [...new Set(profile?.solvedWorkbookIds ?? [])];
    const pubMap = new Map(publicWorkbooks.map((w) => [w.id, w]));
    const mineMap = new Map(
      (learningStats?.workbooks ?? []).map((w) => [w.workbookId, w]),
    );
    ids.sort((a, b) => {
      const ta = pubMap.get(a)?.title ?? mineMap.get(a)?.title ?? a;
      const tb = pubMap.get(b)?.title ?? mineMap.get(b)?.title ?? b;
      return ta.localeCompare(tb, "ko");
    });

    return ids.map((id) => {
      const pb = pubMap.get(id);
      const mine = mineMap.get(id);
      return {
        id,
        title: pb?.title ?? mine?.title ?? id,
        certificationType: pb?.certificationType,
        crowd: crowdAccuracy[id],
        mine,
      };
    });
  }, [profile?.solvedWorkbookIds, publicWorkbooks, crowdAccuracy, learningStats]);

  const closeReviewModal = useCallback(() => {
    setReviewWorkbookId(null);
    setReviewData(null);
    setReviewLoading(false);
    setReviewModalError(null);
  }, []);

  const openReviewForWorkbook = useCallback(async (wid: string) => {
    if (!isApiConfigured()) return;
    setReviewModalError(null);
    setReviewWorkbookId(wid);
    setReviewData(null);
    setReviewLoading(true);
    try {
      const payload = await userApi.getWorkbookReview(wid);
      if (!payload.sessions?.length) {
        setReviewModalError(
          "저장된 문항 채점 기록이 없습니다. 해당 문제집을 다시 한 번 제출하면 여기에서 확인할 수 있습니다.",
        );
      }
      setReviewData(payload);
    } catch (e) {
      setReviewModalError(getApiErrorMessage(e, "채점 내역을 불러오지 못했습니다."));
      setReviewData(null);
    } finally {
      setReviewLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!reviewWorkbookId) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeReviewModal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [reviewWorkbookId, closeReviewModal]);

  const handleSaveCertification = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage("");
    setError("");

    if (!isApiConfigured()) {
      setError("로그인이 필요합니다.");
      return;
    }

    setCertSaving(true);
    try {
      const { user } = await authApi.updateTargetCertification(
        targetCertificationType || null,
      );

      setProfile(user);
      setTargetCertificationType(user.targetCertificationType ?? TARGET_CERT_NONE);
      if (AUTH_USER_KEY) {
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
        notifyAuthStorageChanged();
      }
      setMessage("목표 자격증을 저장했습니다.");
    } catch (err) {
      setError(getApiErrorMessage(err, "목표 자격증 저장 중 오류가 발생했습니다."));
    } finally {
      setCertSaving(false);
    }
  };

  const handleChangePassword = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage("");
    setError("");

    if (!isApiConfigured()) {
      setError("로그인이 필요합니다.");
      return;
    }

    setPasswordSaving(true);
    try {
      await authApi.changePassword(currentPassword, newPassword);

      setCurrentPassword("");
      setNewPassword("");
      setMessage("비밀번호를 변경했습니다.");
    } catch (err) {
      setError(getApiErrorMessage(err, "비밀번호 변경 중 오류가 발생했습니다."));
    } finally {
      setPasswordSaving(false);
    }
  };

  return (
    <main className="min-h-screen bg-canvas px-4 py-10 text-fg">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-fg-subtle">Account</p>
            <h1 className="mt-2 text-3xl font-semibold text-fg">마이페이지</h1>
            <p className="mt-2 text-sm text-fg-muted">
              목표 자격증과 계정·학습 기록을 관리합니다.
            </p>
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

        {profile && learningStats ? (
          <section className="rounded-2xl border border-border-default bg-surface p-5 shadow-card">
            <h2 className="text-lg font-semibold text-fg">나의 학습 현황</h2>
            <p className="mt-1 text-sm text-fg-muted">
              유형별·문제집 연습 포함, 저장된 모든 선택 응답 기준 통합 정답률입니다.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-border-default bg-surface-2 px-4 py-3">
                <p className="text-xs text-fg-subtle">통합 정답률</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-success">
                  {learningStats.overall.totalCount === 0
                    ? "-"
                    : learningStats.overall.accuracy !== null
                      ? `${learningStats.overall.accuracy}%`
                      : "-"}
                </p>
              </div>
              <div className="rounded-xl border border-border-default bg-surface-2 px-4 py-3">
                <p className="text-xs text-fg-subtle">누적 응답 수</p>
                <p className="mt-1 text-xl font-semibold tabular-nums text-fg">
                  {learningStats.overall.totalCount}
                  <span className="text-sm font-normal text-fg-muted"> 문항</span>
                </p>
              </div>
              <div className="rounded-xl border border-border-default bg-surface-2 px-4 py-3">
                <p className="text-xs text-fg-subtle">누적 정답</p>
                <p className="mt-1 text-xl font-semibold tabular-nums text-primary-text">
                  {learningStats.overall.correctCount}
                  <span className="text-sm font-normal text-fg-muted">
                    {" "}
                    / {learningStats.overall.totalCount}
                  </span>
                </p>
              </div>
            </div>
            <p className="mt-3 text-[11px] text-fg-subtle">
              카테고리·추천 모드처럼 문제집이 아닌 풀이도 모두 포함됩니다. 같은 문항을
              여러 번 풀면 그만큼 응답 수가 증가합니다.
            </p>
          </section>
        ) : profile && extrasLoading ? (
          <div className="rounded-2xl border border-border-default bg-surface p-5 text-sm text-fg-muted shadow-card">
            학습 통계를 불러오는 중입니다.
          </div>
        ) : null}

        {profile ? (
          <section className="rounded-2xl border border-border-default bg-surface p-5 shadow-card">
            <h2 className="text-lg font-semibold text-fg">문제집 채점·오답 노트</h2>
            <p className="mt-1 text-sm text-fg-muted">
              완료한 문제집별로 참여자 전체 평균 정답률·내 최초 제출 정답률·재제출을
              포함한 회차별 선택·정오답 내역을 볼 수 있습니다.
            </p>
            <p className="mt-2 text-[11px] text-fg-subtle">
              참여 통계 평균은 일반 회원 최초 제출만 포함합니다.
            </p>
            <ul className="mt-4 flex flex-col gap-3">
              {solvedRows.length === 0 ? (
                <li className="rounded-xl border border-dashed border-border-strong px-3 py-6 text-center text-sm text-fg-subtle">
                  아직 완료한 문제집이 없습니다. 홈에서 문제집을 풀고 제출하면 이곳에
                  표시됩니다.
                </li>
              ) : (
                solvedRows.map((row) => (
                  <li
                    key={row.id}
                    className="rounded-xl border border-border-default bg-surface-2 px-3 py-3"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {row.certificationType ? (
                            <span className="rounded-full border border-border-default bg-surface px-2 py-0.5 text-[10px] text-fg-muted">
                              {row.certificationType}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-2 text-sm font-semibold text-fg">
                          {row.title}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-fg-subtle">
                          <span>
                            전체 평균 정답률{" "}
                            {typeof row.crowd?.accuracy === "number"
                              ? `${row.crowd.accuracy.toFixed(1)}% (${row.crowd.attemptCount}명 참여)`
                              : "-"}
                          </span>
                          <span className="text-success">
                            내 최초 제출 정답률{" "}
                            {row.mine
                              ? `${row.mine.accuracy.toFixed(1)}% (${row.mine.correctCount}/${row.mine.totalCount})`
                              : "-"}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void openReviewForWorkbook(row.id)}
                        className="shrink-0 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-fg transition hover:bg-primary-hover"
                      >
                        채점 결과 보기
                      </button>
                    </div>
                  </li>
                ))
              )}
            </ul>
          </section>
        ) : null}

        <section className="grid gap-6 md:grid-cols-2">
          <form
            onSubmit={handleSaveCertification}
            className="rounded-2xl border border-border-default bg-surface p-5 shadow-card"
          >
            <h2 className="text-lg font-semibold text-fg">목표 자격증</h2>
            <p className="mt-1 text-sm text-fg-muted">
              오늘의 문제는 이 자격증을 기준으로 제공됩니다.
            </p>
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
            <p className="mt-1 text-sm text-fg-muted">
              현재 비밀번호 확인 후 새 비밀번호로 변경합니다.
            </p>
            <div className="mt-4 flex flex-col gap-3">
              <div className="relative">
                <input
                  type={showCurrentPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="현재 비밀번호"
                  className="w-full rounded-xl border border-border-strong bg-input px-3 py-2.5 pr-10 text-sm text-fg outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/40"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-fg-muted hover:text-fg"
                  aria-label={showCurrentPassword ? "비밀번호 숨기기" : "비밀번호 표시"}
                >
                  <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M10 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z" />
                    <path fillRule="evenodd" d="M.664 10.59a1.651 1.651 0 010-1.186A10.004 10.004 0 0110 3c4.257 0 7.893 2.66 9.336 6.41.147.381.146.804 0 1.186A10.004 10.004 0 0110 17c-4.257 0-7.893-2.66-9.336-6.41zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
              <div className="relative">
                <input
                  type={showNewPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="새 비밀번호(6자 이상)"
                  minLength={6}
                  className="w-full rounded-xl border border-border-strong bg-input px-3 py-2.5 pr-10 text-sm text-fg outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/40"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-fg-muted hover:text-fg"
                  aria-label={showNewPassword ? "비밀번호 숨기기" : "비밀번호 표시"}
                >
                  <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M10 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z" />
                    <path fillRule="evenodd" d="M.664 10.59a1.651 1.651 0 010-1.186A10.004 10.004 0 0110 3c4.257 0 7.893 2.66 9.336 6.41.147.381.146.804 0 1.186A10.004 10.004 0 0110 17c-4.257 0-7.893-2.66-9.336-6.41zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={passwordSaving}
              className="mt-4 w-full rounded-xl bg-primary px-3 py-2.5 text-sm font-semibold text-primary-fg transition hover:bg-primary-hover disabled:opacity-60"
            >
              {passwordSaving ? "변경 중..." : "비밀번호 변경"}
            </button>
          </form>
        </section>

        {message ? <p className="text-sm text-success">{message}</p> : null}
        {error ? <p className="text-sm text-danger">{error}</p> : null}

        {reviewWorkbookId ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay px-3 py-6">
            <button
              type="button"
              aria-label="배경을 눌러 닫기"
              className="absolute inset-0 cursor-default bg-transparent"
              onClick={() => closeReviewModal()}
            />
            <div
              role="dialog"
              aria-modal="true"
              className="relative z-10 flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-border-default bg-surface shadow-elevated"
            >
              <div className="flex items-start justify-between gap-3 border-b border-border-default px-4 py-3">
                <div className="min-w-0">
                  <h3 className="truncate text-base font-semibold text-fg">
                    채점 상세 · {reviewData?.title || reviewWorkbookId}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => closeReviewModal()}
                  className="shrink-0 rounded-lg border border-border-strong px-2 py-1 text-xs text-fg-muted hover:bg-surface-hover"
                >
                  닫기
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
                {reviewLoading ? (
                  <p className="text-sm text-fg-muted">불러오는 중…</p>
                ) : (
                  <>
                    {reviewModalError ? (
                      <p className="mb-3 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-warning">
                        {reviewModalError}
                      </p>
                    ) : null}
                    {(reviewData?.sessions ?? []).map((sess, idx) => {
                      const n = idx + 1;
                      return (
                        <details
                          key={`${sess.submittedAt}-${idx}`}
                          className="mb-3 rounded-xl border border-border-default bg-surface-2"
                          open={idx === 0}
                        >
                          <summary className="cursor-pointer list-none px-3 py-2.5 text-xs font-semibold text-fg hover:bg-surface-hover [&::-webkit-details-marker]:hidden">
                            <span className="tabular-nums">
                              제출 #{n} ·{" "}
                              {new Date(sess.submittedAt).toLocaleString("ko-KR")}{" "}
                              · {sess.correctCount}/{sess.totalCount} 문항 정답 (
                              {sess.accuracy}% )
                            </span>
                          </summary>
                          <div className="border-t border-border-default px-3 py-3">
                            <WorkbookReviewItems
                              items={sess.items}
                              itemIdPrefix={`review-${sess.submittedAt}`}
                            />
                          </div>
                        </details>
                      );
                    })}
                  </>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </main>
  );
}
