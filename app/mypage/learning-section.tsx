"use client";

import { Modal } from "@/components/modal";
import { RetryButton } from "@/components/retry-button";
import { WorkbookReviewItems } from "@/components/workbook-review-items";
import {
  getApiErrorMessage,
  isApiConfigured,
  publicApi,
  userApi,
  type LearningStats,
  type UserProfile,
  type WorkbookAccuracy,
  type WorkbookBrief,
  type WorkbookReview,
} from "@/lib/api";
import { useCallback, useEffect, useMemo, useState } from "react";

export function LearningSection({ profile }: { profile: UserProfile }) {
  const [learningStats, setLearningStats] = useState<LearningStats | null>(null);
  const [statsError, setStatsError] = useState("");
  const [extrasLoading, setExtrasLoading] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [publicWorkbooks, setPublicWorkbooks] = useState<WorkbookBrief[]>([]);
  const [crowdAccuracy, setCrowdAccuracy] = useState<Record<string, WorkbookAccuracy>>({});
  const [reviewWorkbookId, setReviewWorkbookId] = useState<string | null>(null);
  const [reviewData, setReviewData] = useState<WorkbookReview | null>(null);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewModalError, setReviewModalError] = useState<string | null>(null);

  useEffect(() => {
    if (!isApiConfigured()) return;
    let cancelled = false;
    void (async () => {
      setExtrasLoading(true);
      setStatsError("");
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
            ? wbRes.map((workbook) => ({
                id: workbook.id,
                title: workbook.title,
                certificationType: workbook.certificationType,
              }))
            : [],
        );
        const accMap: Record<string, WorkbookAccuracy> = {};
        for (const row of Array.isArray(accRes) ? accRes : []) accMap[row.workbookId] = row;
        setCrowdAccuracy(accMap);
      } catch (error) {
        if (!cancelled) {
          setLearningStats(null);
          setStatsError(getApiErrorMessage(error, "학습 기록을 불러오지 못했습니다."));
        }
      } finally {
        if (!cancelled) setExtrasLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [profile.id, reloadKey]);

  const solvedRows = useMemo(() => {
    const ids = [...new Set(profile.solvedWorkbookIds ?? [])];
    const pubMap = new Map(publicWorkbooks.map((workbook) => [workbook.id, workbook]));
    const mineMap = new Map((learningStats?.workbooks ?? []).map((workbook) => [workbook.workbookId, workbook]));
    ids.sort((a, b) => {
      const left = pubMap.get(a)?.title ?? mineMap.get(a)?.title ?? a;
      const right = pubMap.get(b)?.title ?? mineMap.get(b)?.title ?? b;
      return left.localeCompare(right, "ko");
    });
    return ids.map((id) => {
      const published = pubMap.get(id);
      const mine = mineMap.get(id);
      return {
        id,
        title: published?.title ?? mine?.title ?? id,
        certificationType: published?.certificationType,
        crowd: crowdAccuracy[id],
        mine,
      };
    });
  }, [profile.solvedWorkbookIds, publicWorkbooks, crowdAccuracy, learningStats]);

  const closeReviewModal = useCallback(() => {
    setReviewWorkbookId(null);
    setReviewData(null);
    setReviewLoading(false);
    setReviewModalError(null);
  }, []);

  const openReviewForWorkbook = useCallback(async (workbookId: string) => {
    if (!isApiConfigured()) return;
    setReviewModalError(null);
    setReviewWorkbookId(workbookId);
    setReviewData(null);
    setReviewLoading(true);
    try {
      const payload = await userApi.getWorkbookReview(workbookId);
      if (!payload.sessions?.length) {
        setReviewModalError(
          "저장된 문항 채점 기록이 없습니다. 해당 문제집을 다시 한 번 제출하면 여기에서 확인할 수 있습니다.",
        );
      }
      setReviewData(payload);
    } catch (error) {
      setReviewModalError(getApiErrorMessage(error, "채점 내역을 불러오지 못했습니다."));
      setReviewData(null);
    } finally {
      setReviewLoading(false);
    }
  }, []);

  return (
    <>
      {statsError ? (
        <div className="rounded-2xl border border-danger/40 bg-danger-soft p-5 text-sm text-fg shadow-card">
          <p>{statsError}</p>
          <RetryButton onRetry={() => setReloadKey((value) => value + 1)} />
        </div>
      ) : learningStats ? (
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
                <span className="text-sm font-normal text-fg-muted"> / {learningStats.overall.totalCount}</span>
              </p>
            </div>
          </div>
          <p className="mt-3 text-xs text-fg-subtle">
            카테고리·추천 모드처럼 문제집이 아닌 풀이도 모두 포함됩니다. 같은 문항을 여러 번 풀면 그만큼
            응답 수가 증가합니다.
          </p>
        </section>
      ) : extrasLoading ? (
        <div className="rounded-2xl border border-border-default bg-surface p-5 text-sm text-fg-muted shadow-card">
          학습 통계를 불러오는 중입니다.
        </div>
      ) : null}

      <section className="rounded-2xl border border-border-default bg-surface p-5 shadow-card">
        <h2 className="text-lg font-semibold text-fg">문제집 채점·오답 노트</h2>
        <p className="mt-1 text-sm text-fg-muted">
          완료한 문제집별로 참여자 전체 평균 정답률·내 최초 제출 정답률·재제출을 포함한 회차별 선택·정오답
          내역을 볼 수 있습니다.
        </p>
        <p className="mt-2 text-xs text-fg-subtle">참여 통계 평균은 일반 회원 최초 제출만 포함합니다.</p>
        <ul className="mt-4 flex flex-col gap-3">
          {statsError ? (
            <li className="rounded-xl border border-dashed border-border-strong px-3 py-6 text-center text-sm text-fg-subtle">
              학습 기록을 불러오지 못해 문제집 목록을 표시하지 않습니다.
            </li>
          ) : extrasLoading ? (
            <li className="rounded-xl border border-dashed border-border-strong px-3 py-6 text-center text-sm text-fg-subtle">
              학습 기록을 불러오는 중입니다.
            </li>
          ) : solvedRows.length === 0 ? (
            <li className="rounded-xl border border-dashed border-border-strong px-3 py-6 text-center text-sm text-fg-subtle">
              아직 완료한 문제집이 없습니다. 홈에서 문제집을 풀고 제출하면 이곳에 표시됩니다.
            </li>
          ) : (
            solvedRows.map((row) => (
              <li key={row.id} className="rounded-xl border border-border-default bg-surface-2 px-3 py-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    {row.certificationType ? (
                      <span className="rounded-full border border-border-default bg-surface px-2 py-0.5 text-xs text-fg-muted">
                        {row.certificationType}
                      </span>
                    ) : null}
                    <p className="mt-2 text-sm font-semibold text-fg">{row.title}</p>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-fg-subtle">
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

      <Modal
        open={Boolean(reviewWorkbookId)}
        onClose={closeReviewModal}
        titleId="review-dialog-title"
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-border-default bg-surface shadow-elevated"
      >
            <div className="flex items-start justify-between gap-3 border-b border-border-default px-4 py-3">
              <h2 id="review-dialog-title" className="truncate text-base font-semibold text-fg">
                채점 상세 · {reviewData?.title || reviewWorkbookId}
              </h2>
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
                  {(reviewData?.sessions ?? []).map((session, idx) => (
                    <details
                      key={`${session.submittedAt}-${idx}`}
                      className="mb-3 rounded-xl border border-border-default bg-surface-2"
                      open={idx === 0}
                    >
                      <summary className="cursor-pointer list-none px-3 py-2.5 text-xs font-semibold text-fg hover:bg-surface-hover [&::-webkit-details-marker]:hidden">
                        <span className="tabular-nums">
                          제출 #{idx + 1} · {new Date(session.submittedAt).toLocaleString("ko-KR")} ·{" "}
                          {session.correctCount}/{session.totalCount} 문항 정답 ({session.accuracy}%)
                        </span>
                      </summary>
                      <div className="border-t border-border-default px-3 py-3">
                        <WorkbookReviewItems items={session.items} itemIdPrefix={`review-${session.submittedAt}`} />
                      </div>
                    </details>
                  ))}
                </>
              )}
            </div>
      </Modal>
    </>
  );
}
