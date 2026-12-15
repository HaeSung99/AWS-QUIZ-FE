"use client";

import {
  authApi,
  isApiConfigured,
  isUnauthorizedError,
  publicApi,
  userApi,
  type Notice,
  type WeakCategory,
  type Workbook,
  type WorkbookAccuracy,
  type AuthUser,
} from "@/lib/api";
import Link from "next/link";
import {
  AUTH_STORAGE_CHANGED_EVENT,
  clearClientAuthStorage,
} from "@/lib/auth-client";
import { formatDateTimeSeoul } from "@/lib/date-kst";
import {
  SITE_HOME_CONTENT_NOTICE,
  SITE_HOME_HERO_LEDE,
  SITE_SCREEN_READER_SEO_NARRATION,
} from "@/lib/seo";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const ACCESS_TOKEN_KEY = process.env.NEXT_PUBLIC_AUTH_TOKEN_KEY;
const AUTH_USER_KEY = process.env.NEXT_PUBLIC_AUTH_USER_KEY;
const NOTICE_HOME_MAX = 4;
const WORKBOOK_PAGE_SIZE = 10;
const OPEN_CHAT_URL = "https://open.kakao.com/o/spyj5doi";
const CONTACT_EMAIL = "inseok1999@gmail.com";
const SITE_CERT_GUIDE = {
  title: "AWS 자격증 가이드",
  groups: [
    {
      cert: "SAA-C03",
      note: "참고용 가이드",
      href: "/guide/saa-c03",
    },
    {
      cert: "CLF-C02",
      note: "준비중입니다.",
      href: "/guide/clf-c02",
    },
  ],
  officialDocs: {
    label: "AWS 공식 문서",
    href: "https://docs.aws.amazon.com/",
  },
};

type NoticeItem = Notice;
type WorkbookItem = Workbook;
type WeakCategoryItem = WeakCategory;
type StoredUser = AuthUser;

function clearAuthIfUnauthorized(err: unknown) {
  if (isUnauthorizedError(err)) {
    clearClientAuthStorage();
  }
}

const workbookLatestTime = (w: WorkbookItem) => {
  const u = w.updatedAt ? new Date(w.updatedAt).getTime() : NaN;
  const c = w.createdAt ? new Date(w.createdAt).getTime() : NaN;
  if (!Number.isNaN(u)) return u;
  if (!Number.isNaN(c)) return c;
  return 0;
};

export default function HomeClient() {
  const [search, setSearch] = useState("");
  const [workbookPage, setWorkbookPage] = useState(1);
  const [noticeItems, setNoticeItems] = useState<NoticeItem[]>([]);
  const [workbookItems, setWorkbookItems] = useState<WorkbookItem[]>([]);
  const [workbookAccuracyMap, setWorkbookAccuracyMap] = useState<
    Record<string, number>
  >({});
  const [personalWorkbookAccuracyMap, setPersonalWorkbookAccuracyMap] =
    useState<Record<string, number>>({});
  const [myWeakCategories, setMyWeakCategories] = useState<WeakCategoryItem[]>(
    [],
  );
  const [globalWeakCategories, setGlobalWeakCategories] = useState<
    WeakCategoryItem[]
  >([]);
  const [weakCategoriesLoading, setWeakCategoriesLoading] = useState(false);
  const [weaknessComment, setWeaknessComment] = useState("");
  const [weaknessCommentLoading, setWeaknessCommentLoading] = useState(false);
  const [weaknessProgress, setWeaknessProgress] = useState<{
    attemptCount: number;
    requiredAttemptCount: number;
    remainingAttemptCount: number;
    ready: boolean;
  } | null>(null);
  const [solvedWorkbookIds, setSolvedWorkbookIds] = useState<string[]>([]);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [targetCertificationType, setTargetCertificationType] = useState<string | null>(null);
  const [showDailyCertModal, setShowDailyCertModal] = useState(false);
  const [copyMessage, setCopyMessage] = useState("");
  const sentVisitEventsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (typeof window === "undefined" || !ACCESS_TOKEN_KEY) return;

    const syncLoginFromStorage = () => {
      const token = localStorage.getItem(ACCESS_TOKEN_KEY);
      const loggedIn = Boolean(token);
      setIsLoggedIn(loggedIn);
      if (!loggedIn) {
        setSolvedWorkbookIds([]);
        setTargetCertificationType(null);
        setMyWeakCategories([]);
        setGlobalWeakCategories([]);
        setWeaknessComment("");
        setWeaknessProgress(null);
        setPersonalWorkbookAccuracyMap({});
      }
    };

    window.addEventListener(AUTH_STORAGE_CHANGED_EVENT, syncLoginFromStorage);
    return () =>
      window.removeEventListener(
        AUTH_STORAGE_CHANGED_EVENT,
        syncLoginFromStorage,
      );
  }, []);

  const fetchPersonalWorkbookAccuracy = useCallback(() => {
    if (
      !isApiConfigured() ||
      !ACCESS_TOKEN_KEY ||
      typeof window === "undefined"
    ) {
      return;
    }
    const token = localStorage.getItem(ACCESS_TOKEN_KEY);
    if (!token) {
      setPersonalWorkbookAccuracyMap({});
      return;
    }
    void (async () => {
      try {
        const data = await userApi.getLearningStats();
        const m: Record<string, number> = {};
        for (const row of Array.isArray(data.workbooks) ? data.workbooks : []) {
          m[row.workbookId] = row.accuracy;
        }
        setPersonalWorkbookAccuracyMap(m);
      } catch (err) {
        clearAuthIfUnauthorized(err);
        setPersonalWorkbookAccuracyMap({});
      }
    })();
  }, []);

  useEffect(() => {
    fetchPersonalWorkbookAccuracy();
    window.addEventListener(AUTH_STORAGE_CHANGED_EVENT, fetchPersonalWorkbookAccuracy);
    return () => {
      window.removeEventListener(
        AUTH_STORAGE_CHANGED_EVENT,
        fetchPersonalWorkbookAccuracy,
      );
    };
  }, [fetchPersonalWorkbookAccuracy]);

  const getClientKey = useCallback(() => {
    if (typeof window === "undefined") return "";
    const saved = localStorage.getItem("aws_quiz_visit_key");
    const clientKey =
      saved ||
      (typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`);
    if (!saved) {
      localStorage.setItem("aws_quiz_visit_key", clientKey);
    }
    return clientKey;
  }, []);

  const trackVisitEvent = useCallback(
    (eventType: string) => {
      if (!isApiConfigured() || typeof window === "undefined") return;
      if (sentVisitEventsRef.current.has(eventType)) return;
      sentVisitEventsRef.current.add(eventType);
      const clientKey = getClientKey();
      const isLoggedInNow = ACCESS_TOKEN_KEY
        ? Boolean(localStorage.getItem(ACCESS_TOKEN_KEY))
        : false;
      void publicApi.trackVisit({
          clientKey,
          eventType,
          isLoggedIn: isLoggedInNow,
        })
        .catch(() => undefined);
    },
    [getClientKey],
  );

  useEffect(() => {
    if (!isApiConfigured()) return;
    void (async () => {
      try {
        const data = await publicApi.getNotices();
        setNoticeItems(Array.isArray(data) ? data : []);
      } catch {
        setNoticeItems([]);
      }
    })();
  }, []);

  useEffect(() => {
    if (!isApiConfigured() || !ACCESS_TOKEN_KEY || typeof window === "undefined")
      return;
    const token = localStorage.getItem(ACCESS_TOKEN_KEY);
    if (!token) return;

    void (async () => {
      setWeakCategoriesLoading(true);
      try {
        const [personal, global] = await Promise.all([
          userApi.getWeakCategories(),
          userApi.getGlobalWeakCategories(),
        ]);
        setMyWeakCategories(Array.isArray(personal) ? personal : []);
        setGlobalWeakCategories(Array.isArray(global) ? global : []);
      } catch (err) {
        clearAuthIfUnauthorized(err);
        setMyWeakCategories([]);
        setGlobalWeakCategories([]);
      } finally {
        setWeakCategoriesLoading(false);
      }
    })();

    void (async () => {
      setWeaknessCommentLoading(true);
      try {
        const data = await userApi.getWeaknessComment();
        setWeaknessComment(data.comment);
        setWeaknessProgress({
          attemptCount: data.attemptCount,
          requiredAttemptCount: data.requiredAttemptCount,
          remainingAttemptCount: data.remainingAttemptCount,
          ready: data.ready,
        });
      } catch (err) {
        clearAuthIfUnauthorized(err);
        setWeaknessComment("");
        setWeaknessProgress(null);
      } finally {
        setWeaknessCommentLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!isApiConfigured()) return;
    void (async () => {
      try {
        const data = await publicApi.getWorkbooks();
        setWorkbookItems(Array.isArray(data) ? data : []);
      } catch {
        setWorkbookItems([]);
      }
    })();
  }, []);

  useEffect(() => {
    if (!isApiConfigured()) return;
    void (async () => {
      try {
        const data = await publicApi.getWorkbookAccuracy();
        if (!Array.isArray(data)) {
          setWorkbookAccuracyMap({});
          return;
        }
        const map: Record<string, number> = {};
        for (const row of data) {
          map[row.workbookId] = row.accuracy;
        }
        setWorkbookAccuracyMap(map);
      } catch {
        setWorkbookAccuracyMap({});
      }
    })();
  }, []);

  useEffect(() => {
    trackVisitEvent("page_view");

    const dwellTimer = window.setTimeout(() => {
      trackVisitEvent("dwell_5s");
    }, 5_000);

    const onScroll = () => {
      trackVisitEvent("scroll");
      window.removeEventListener("scroll", onScroll);
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      window.clearTimeout(dwellTimer);
      window.removeEventListener("scroll", onScroll);
    };
  }, [trackVisitEvent]);

  useEffect(() => {
    if (
      !isApiConfigured() ||
      !ACCESS_TOKEN_KEY ||
      !AUTH_USER_KEY ||
      typeof window === "undefined"
    ) {
      return;
    }

    const token = localStorage.getItem(ACCESS_TOKEN_KEY);
    const rawUser = localStorage.getItem(AUTH_USER_KEY);
    if (!token || !rawUser) return;

    void (async () => {
      try {
        const parsed = JSON.parse(rawUser) as StoredUser;
        if (Array.isArray(parsed.solvedWorkbookIds)) {
          setSolvedWorkbookIds(parsed.solvedWorkbookIds);
        }
        setTargetCertificationType(parsed.targetCertificationType ?? null);
      } catch {
        setSolvedWorkbookIds([]);
        setTargetCertificationType(null);
      }

      try {
        const { user } = await authApi.me();
        const solved = Array.isArray(user?.solvedWorkbookIds)
          ? user.solvedWorkbookIds
          : [];
        setSolvedWorkbookIds(solved);
        setTargetCertificationType(user?.targetCertificationType ?? null);
        setIsLoggedIn(true);

        if (user) {
          localStorage.setItem(
            AUTH_USER_KEY,
            JSON.stringify({ ...user, solvedWorkbookIds: solved }),
          );
        }
      } catch (err) {
        clearAuthIfUnauthorized(err);
        setIsLoggedIn(false);
        setSolvedWorkbookIds([]);
        setTargetCertificationType(null);
      }
    })();
  }, []);

  const noticePreview = noticeItems.slice(0, NOTICE_HOME_MAX);
  const filteredWorkbooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return workbookItems;
    return workbookItems.filter((w) => w.title.toLowerCase().includes(q));
  }, [search, workbookItems]);

  const sortedFilteredWorkbooks = useMemo(
    () =>
      [...filteredWorkbooks].sort(
        (a, b) => workbookLatestTime(b) - workbookLatestTime(a),
      ),
    [filteredWorkbooks],
  );

  const workbookTotalPages = useMemo(
    () =>
      Math.max(
        1,
        Math.ceil(sortedFilteredWorkbooks.length / WORKBOOK_PAGE_SIZE),
      ),
    [sortedFilteredWorkbooks.length],
  );

  useEffect(() => {
    setWorkbookPage((p) => Math.min(Math.max(1, p), workbookTotalPages));
  }, [workbookTotalPages]);

  const displayedWorkbooks = useMemo(() => {
    const start = (workbookPage - 1) * WORKBOOK_PAGE_SIZE;
    return sortedFilteredWorkbooks.slice(start, start + WORKBOOK_PAGE_SIZE);
  }, [sortedFilteredWorkbooks, workbookPage]);

  const workbookRangeLabel = useMemo(() => {
    const total = sortedFilteredWorkbooks.length;
    if (total === 0) return "";
    const from = (workbookPage - 1) * WORKBOOK_PAGE_SIZE + 1;
    const to = Math.min(workbookPage * WORKBOOK_PAGE_SIZE, total);
    return `${from}–${to} / 전체 ${total}개`;
  }, [sortedFilteredWorkbooks.length, workbookPage]);
  const topWeakCategory = myWeakCategories[0] ?? null;
  const learningSummaryCards = [
    {
      label: "풀이 완료",
      value: `${solvedWorkbookIds.length}/${workbookItems.length || "-"}`,
      helper: "완료한 문제집",
      tone: "success" as const,
    },
    {
      label: "약점 분석",
      value: isLoggedIn
        ? weaknessProgress
          ? weaknessProgress.ready
            ? "준비 완료"
            : `${weaknessProgress.remainingAttemptCount}문제 남음`
          : "기록 대기"
        : "로그인 필요",
      helper: weaknessProgress
        ? `${weaknessProgress.attemptCount}/${weaknessProgress.requiredAttemptCount}문제 기록`
        : "최근 50문제 기준",
      tone: "ai" as const,
    },
    {
      label: "이용자님의 주요 약점",
      value: isLoggedIn
        ? (topWeakCategory?.category ?? "데이터 대기")
        : "로그인 필요",
      helper: !isLoggedIn
        ? "로그인하면 개인 약점이 표시됩니다"
        : topWeakCategory
          ? `개인 풀이 기준 오답률 ${topWeakCategory.wrongRate.toFixed(1)}%`
          : "문제를 풀면 개인 약점이 표시됩니다",
      tone: "primary" as const,
    },
  ];

  const onCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopyMessage("메일 복사 완료!");
      setTimeout(() => setCopyMessage(""), 2000);
    } catch {
      setCopyMessage("메일 복사 실패. 다시 시도해주세요.");
      setTimeout(() => setCopyMessage(""), 2000);
    }
  };

  const handleDailyQuestionClick = () => {
    if (!isLoggedIn) {
      window.location.href = "/login";
      return;
    }
    if (!targetCertificationType) {
      setShowDailyCertModal(true);
      return;
    }
    window.location.href = "/Quiz?daily=true";
  };

  const renderWeakCategoryList = (
    title: string,
    items: WeakCategoryItem[],
    emptyText: string,
    isLoading: boolean,
  ) => (
    <section className="rounded-xl border border-border-default bg-surface p-4 shadow-card">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
          {title}
        </h2>
        {showDailyCertModal ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay px-4">
            <div className="w-full max-w-md rounded-2xl border border-border-default bg-surface p-6 shadow-elevated">
              <h2 className="text-lg font-semibold text-fg">목표 자격증을 먼저 선택해주세요</h2>
              <p className="mt-3 text-sm leading-6 text-fg-muted">
                오늘의 문제는 준비 중인 자격증을 기준으로 제공됩니다. 마이페이지에서 목표
                자격증을 선택한 뒤 다시 시도해주세요.
              </p>
              <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
                <Link
                  href="/mypage"
                  className="inline-flex justify-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-fg transition hover:bg-primary-hover"
                >
                  마이페이지로 이동
                </Link>
                <button
                  type="button"
                  onClick={() => setShowDailyCertModal(false)}
                  className="inline-flex justify-center rounded-lg border border-border-strong px-4 py-2 text-sm text-fg-muted transition hover:bg-surface-hover"
                >
                  닫기
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
      <ul className="mt-3 flex flex-col gap-2">
        {isLoading ? (
          <>
            {[0, 1, 2].map((idx) => (
              <li
                key={`${title}-loading-${idx}`}
                className="rounded-lg border border-border-default bg-surface-2 px-3 py-2"
              >
                <div className="h-4 w-32 animate-pulse rounded bg-surface-hover" />
                <div className="mt-2 h-3 w-48 animate-pulse rounded bg-border-default" />
              </li>
            ))}
          </>
        ) : items.length > 0 ? (
          items.map((item) => (
            <li
              key={`${title}-${item.category}`}
              className="rounded-lg border border-border-default bg-surface-2 px-3 py-3 transition hover:border-primary/50"
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-medium text-fg">
                    {item.category}
                  </p>
                  <p className="mt-0.5 text-xs text-fg-subtle">
                    오답 {item.wrongCount}개 / 풀이 {item.totalCount}개 · 오답률{" "}
                    {item.wrongRate.toFixed(1)}%
                  </p>
                </div>
                <Link
                  href={
                    isLoggedIn
                      ? `/Quiz?category=${encodeURIComponent(item.category)}`
                      : "/login"
                  }
                  className="inline-flex shrink-0 items-center justify-center rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-fg transition hover:bg-primary-hover"
                >
                  이 유형 풀기
                </Link>
              </div>
            </li>
          ))
        ) : (
          <li className="rounded-lg border border-dashed border-border-strong px-3 py-4 text-center text-xs text-fg-subtle">
            {emptyText}
          </li>
        )}
      </ul>
    </section>
  );

  return (
    <main
      className="min-h-screen bg-canvas px-4 py-10 text-fg"
      onClickCapture={() => trackVisitEvent("click")}
    >
      <p className="sr-only">{SITE_SCREEN_READER_SEO_NARRATION}</p>
      <div className="mx-auto flex w-full max-w-[81rem] flex-col gap-7">
        {/* Hero section - warm gradient */}
        <section className="overflow-hidden rounded-2xl border border-border-default bg-gradient-to-br from-surface via-primary-soft/30 to-surface p-5 shadow-card sm:p-7 dark:from-surface dark:via-primary-soft/20 dark:to-surface">
          <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
            <div className="flex flex-col gap-4">
              <header className="space-y-4">
                <div className="inline-flex rounded-full border border-primary/30 bg-primary-soft px-3 py-1 text-[11px] font-medium text-primary-text">
                  AWS 시험 대비 학습 대시보드
                </div>
                <div>
                  <h1 className="text-2xl font-semibold tracking-tight text-fg sm:text-4xl">
                    약점을 찾고, 다음에 풀 문제까지 이어가는 AWS Quiz KR
                  </h1>
                  <p className="mt-3 max-w-3xl text-sm leading-7 text-fg-muted">
                    {SITE_HOME_HERO_LEDE}
                  </p>
                </div>
              </header>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleDailyQuestionClick}
                  className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-fg transition hover:bg-primary-hover"
                >
                  오늘의 문제 풀기
                </button>
                <a
                  href="#workbooks"
                  className="inline-flex items-center justify-center rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-fg-muted transition hover:bg-surface-hover hover:text-fg"
                >
                  문제집 둘러보기
                </a>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
              {learningSummaryCards.map((card) => (
                <article
                  key={card.label}
                  className={`rounded-xl border p-4 ${
                    card.tone === "success"
                      ? "border-success/30 bg-success-soft"
                      : card.tone === "ai"
                        ? "border-ai/30 bg-ai-soft"
                        : "border-primary/30 bg-primary-soft"
                  }`}
                >
                  <p className="text-[11px] font-medium uppercase tracking-wide text-fg-muted">
                    {card.label}
                  </p>
                  <p className="mt-1 text-xl font-semibold text-fg">
                    {card.value}
                  </p>
                  <p className="mt-1 text-xs text-fg-muted">{card.helper}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Event banner - success tone */}
        <section
          className="rounded-2xl border border-success/30 bg-success-soft p-5 shadow-card"
          aria-labelledby="home-event-heading"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p
                id="home-event-heading"
                className="text-xs font-semibold uppercase tracking-wide text-success"
              >
                이벤트 (2026-05-06 ~ 진행중)
              </p>
              <p className="mt-2 text-sm leading-relaxed text-fg">
                이용후기와 자격증 취득 인증, 서비스 이용 인증 샷을 오픈채팅으로
                보내주시면 메가커피 아메리카노 기프티콘을 드리고 있습니다.
              </p>
              <p className="mt-2 text-xs leading-relaxed text-fg-muted">
                서비스 후기에 사용 가능한 경우에 한해 제공합니다.{" "}
                <strong className="font-medium text-fg">
                  동의해 주신 분만
                </strong>{" "}
                대상입니다.
              </p>
              <p className="mt-2 text-xs leading-relaxed text-fg-muted">
                <strong className="font-medium text-fg">안내사항</strong>
                {": "}
                이벤트는 조기 종료될 수 있으며,
                문제집을{" "}
                <strong className="font-medium text-fg">
                  10개 이상 풀어본 분만
                </strong>{" "}
                참여할 수 있습니다.
              </p>
            </div>
            <Link
              href={OPEN_CHAT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center justify-center rounded-lg bg-success px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90"
            >
              오픈채팅
            </Link>
          </div>
        </section>

        {/* AI weakness section - ai tone */}
        <section className="rounded-2xl border border-ai/30 bg-ai-soft p-5 shadow-card">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-ai">
                  AI 약점 분석
                </h3>
                <span className="rounded-full border border-ai/30 bg-surface px-2 py-0.5 text-[10px] text-fg-muted">
                  최근 50문제 기준
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-fg">
                {isLoggedIn
                  ? weaknessCommentLoading
                    ? "최근 풀이 기록을 바탕으로 AI 약점분석을 불러오는 중입니다..."
                    : weaknessComment.trim().length > 0
                      ? weaknessComment
                      : weaknessProgress && !weaknessProgress.ready ? (
                          <>
                            AI 약점 코멘트는 최근{" "}
                            {weaknessProgress.requiredAttemptCount}문제 풀이
                            기록이 쌓인 뒤 제공됩니다. (현재{" "}
                            {weaknessProgress.attemptCount}/
                            {weaknessProgress.requiredAttemptCount})
                          </>
                        ) : (
                          "풀이 기록이 쌓이면 최근 성장 흐름을 반영한 AI 약점 코멘트를 보여드립니다."
                        )
                  : "로그인하면 최근 풀이 기록을 바탕으로 AI 약점 분석을 볼 수 있습니다."}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-fg-muted">
                {isLoggedIn && weaknessProgress ? (
                  weaknessProgress.ready ? (
                    <>
                      최근 {weaknessProgress.attemptCount}문제 풀이 기록을
                      기준으로 약점 분석을 제공하고 있습니다.
                    </>
                  ) : (
                    <>
                      AI 약점분석까지{" "}
                      {weaknessProgress.remainingAttemptCount}문제 남았습니다.
                      현재 {weaknessProgress.attemptCount}/
                      {weaknessProgress.requiredAttemptCount}문제 풀이 기록이
                      쌓였습니다.
                    </>
                  )
                ) : (
                  "AI 약점분석은 최근 50문제 풀이 기록이 쌓이면 제공됩니다."
                )}
              </p>
            </div>
            {!isLoggedIn ? (
              <Link
                href="/login"
                className="inline-flex shrink-0 items-center justify-center rounded-lg bg-ai px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90"
              >
                유사 문제 풀기
              </Link>
            ) : weaknessCommentLoading ? (
              <span
                title="약점 분석 정보를 불러오는 중입니다."
                aria-disabled
                className="inline-flex shrink-0 cursor-not-allowed items-center justify-center rounded-lg border border-ai/30 bg-surface px-4 py-2 text-xs font-semibold text-fg-subtle"
              >
                유사 문제 풀기
              </span>
            ) : weaknessProgress?.ready ? (
              <Link
                href="/Quiz?recommended=weakness"
                className="inline-flex shrink-0 items-center justify-center rounded-lg bg-ai px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90"
              >
                유사 문제 풀기
              </Link>
            ) : (
              <span
                title={
                  weaknessProgress
                    ? `최근 ${weaknessProgress.requiredAttemptCount}문제 기록을 채운 뒤 이용할 수 있습니다.`
                    : "풀이 기록을 불러오지 못했습니다."
                }
                aria-disabled
                className="inline-flex shrink-0 cursor-not-allowed items-center justify-center rounded-lg border border-ai/30 bg-surface px-4 py-2 text-xs font-semibold text-fg-subtle"
              >
                유사 문제 풀기
              </span>
            )}
          </div>
        </section>

        {/* Weak categories */}
        <section className="grid gap-4 lg:grid-cols-2">
          {renderWeakCategoryList(
            "내가 자주 틀리는 유형",
            myWeakCategories,
            isLoggedIn
              ? "아직 누적된 풀이 기록이 없습니다."
              : "로그인하면 내 약점 유형을 볼 수 있습니다.",
            weakCategoriesLoading,
          )}
          {renderWeakCategoryList(
            "전체 이용자가 자주 틀리는 유형",
            globalWeakCategories,
            "아직 누적된 풀이 기록이 없습니다.",
            weakCategoriesLoading,
          )}
        </section>

        {/* Workbooks section */}
        <section id="workbooks">
          <div className="grid gap-4 xl:grid-cols-[0.75fr_1.25fr]">
            <div className="grid gap-4">
              {/* Notices */}
              <section className="flex min-h-0 flex-col rounded-xl border border-border-default bg-surface p-4 shadow-card">
                <h2 className="shrink-0 text-xs font-semibold uppercase tracking-wide text-fg-muted">
                  공지
                </h2>
                <ul className="mt-2 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-0.5 text-sm leading-relaxed text-fg-muted">
                  {noticePreview.length > 0 ? (
                    noticePreview.map((item) => (
                      <li
                        key={item.id}
                        className="rounded-lg border border-border-default bg-surface-2 px-3 py-2"
                      >
                        <p className="text-xs font-medium text-fg">
                          {item.pinned ? (
                            <span className="mr-1 text-warning">
                              [필독]
                            </span>
                          ) : null}
                          {item.title}
                        </p>
                        <p className="mt-1 line-clamp-2 whitespace-pre-line break-words text-xs text-fg-muted">
                          {item.body}
                        </p>
                      </li>
                    ))
                  ) : (
                    <li className="rounded-md border border-dashed border-border-strong px-2.5 py-4 text-center text-xs text-fg-subtle">
                      등록된 공지가 없습니다.
                    </li>
                  )}
                </ul>
                <Link
                  href="/notice"
                  className="mt-2 shrink-0 text-center text-xs text-primary-text underline-offset-2 hover:underline"
                >
                  공지 더보기 →
                </Link>
              </section>

              {/* Cert guide */}
              <section className="flex min-h-0 flex-col rounded-xl border border-border-default bg-surface p-4 shadow-card">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
                  {SITE_CERT_GUIDE.title}
                </h2>
                <ul className="mt-2 flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto pr-0.5">
                  {SITE_CERT_GUIDE.groups.map((group) => (
                    <li
                      key={group.cert}
                      className="rounded-lg border border-border-default bg-surface-2 px-3 py-2"
                    >
                      <p className="text-xs font-semibold text-fg">
                        {group.cert}
                      </p>
                      <p className="mt-0.5 text-[11px] text-fg-subtle">
                        {group.note}
                      </p>
                      <Link
                        href={group.href}
                        className="mt-2 inline-flex rounded-md border border-border-strong px-2 py-1 text-xs text-primary-text transition hover:bg-surface-hover"
                      >
                        가이드 보러가기 →
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link
                  href={SITE_CERT_GUIDE.officialDocs.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 shrink-0 text-xs text-primary-text underline-offset-2 hover:underline"
                >
                  {SITE_CERT_GUIDE.officialDocs.label} →
                </Link>
              </section>
            </div>

            {/* Workbook list */}
            <section className="flex min-h-[520px] flex-col rounded-xl border border-border-default bg-surface p-4 shadow-card">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
                    문제집
                  </h2>
                  <p className="mt-1 text-[11px] text-fg-subtle">
                    검색어와 일치하는 문제집 목록입니다.
                  </p>
                </div>
                <div className="flex w-full shrink-0 flex-col items-stretch gap-2 sm:w-auto sm:max-w-xs sm:items-end">
                  <label htmlFor="main-search" className="sr-only">
                    문제집 검색
                  </label>
                  <input
                    id="main-search"
                    type="search"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setWorkbookPage(1);
                      if (e.target.value.trim()) {
                        trackVisitEvent("search_input");
                      }
                    }}
                    placeholder="문제집 제목 검색 (예: SAA)"
                    className="w-full rounded-lg border border-border-strong bg-input px-3 py-2 text-sm text-fg placeholder:text-fg-subtle outline-none ring-primary/40 focus:border-primary focus:ring-2"
                  />
                  {sortedFilteredWorkbooks.length > WORKBOOK_PAGE_SIZE ? (
                    <span className="rounded-full border border-border-default bg-surface-2 px-2 py-0.5 text-[10px] text-fg-subtle sm:self-end">
                      페이지당 {WORKBOOK_PAGE_SIZE}개
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="mt-3 min-h-0 flex-1 overflow-y-auto pr-0.5">
                {filteredWorkbooks.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border-strong px-2 py-8 text-center text-xs text-fg-subtle">
                    검색 결과가 없습니다.
                  </p>
                ) : (
                  <>
                    <ul className="grid gap-2">
                    {displayedWorkbooks.map((workbook) => {
                      const solved = solvedWorkbookIds.includes(workbook.id);
                      const accuracy = workbookAccuracyMap[workbook.id];
                      return (
                        <li
                          key={workbook.id}
                          className="rounded-xl border border-border-default bg-surface-2 px-3 py-3 transition hover:border-primary/50"
                        >
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="rounded-full border border-border-default bg-surface px-2 py-0.5 text-[10px] text-fg-muted">
                                  {workbook.certificationType}
                                </span>
                                {solved ? (
                                  <span className="rounded-full border border-success/40 bg-success-soft px-2 py-0.5 text-[10px] text-success">
                                    완료
                                  </span>
                                ) : null}
                              </div>
                              <p className="mt-2 text-sm font-semibold leading-snug text-fg">
                                {workbook.title}
                              </p>
                              <p className="mt-1 line-clamp-2 text-xs text-fg-subtle">
                                {workbook.summary}
                              </p>
                              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-fg-subtle">
                                <span className="text-primary-text">
                                  전체 평균 정답률{" "}
                                  {typeof accuracy === "number"
                                    ? `${accuracy.toFixed(1)}%`
                                    : "-"}
                                  {isLoggedIn ? (
                                    <span className="text-fg-muted">
                                      {" "}
                                      · 내 최초 제출 정답률{" "}
                                      {typeof personalWorkbookAccuracyMap[
                                        workbook.id
                                      ] === "number"
                                        ? `${personalWorkbookAccuracyMap[
                                            workbook.id
                                          ].toFixed(1)}%`
                                        : solved
                                          ? "-"
                                          : "—"}
                                    </span>
                                  ) : null}
                                </span>
                                <span>
                                  수정일 {formatDateTimeSeoul(workbook.updatedAt)}
                                </span>
                              </div>
                            </div>
                            <Link
                              href={
                                isLoggedIn
                                  ? `/Quiz?workbookId=${workbook.id}`
                                  : "/login"
                              }
                              className="inline-flex shrink-0 items-center justify-center rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-fg transition hover:bg-primary-hover"
                            >
                              문제 풀기
                            </Link>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                    {sortedFilteredWorkbooks.length > WORKBOOK_PAGE_SIZE ? (
                      <nav
                        className="mt-4 flex flex-col gap-2 border-t border-border-default pt-3 sm:flex-row sm:items-center sm:justify-between"
                        aria-label="문제집 페이지"
                      >
                        <p className="text-[11px] text-fg-subtle">
                          {workbookRangeLabel}
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={workbookPage <= 1}
                            onClick={() =>
                              setWorkbookPage((p) => Math.max(1, p - 1))
                            }
                            className="rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-fg-muted transition hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            이전
                          </button>
                          <span className="text-xs tabular-nums text-fg-muted">
                            {workbookPage} / {workbookTotalPages}
                          </span>
                          <button
                            type="button"
                            disabled={workbookPage >= workbookTotalPages}
                            onClick={() =>
                              setWorkbookPage((p) =>
                                Math.min(workbookTotalPages, p + 1),
                              )
                            }
                            className="rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-fg-muted transition hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            다음
                          </button>
                        </div>
                      </nav>
                    ) : null}
                  </>
                )}
              </div>
            </section>
          </div>
        </section>

        {/* Content notice */}
        <section
          id="content-notice"
          aria-labelledby="home-content-notice-heading"
          className="rounded-xl border border-border-default bg-surface px-4 py-4 shadow-card sm:px-5"
        >
          <h2
            id="home-content-notice-heading"
            className="text-xs font-semibold text-fg-muted"
          >
            학습 자료 안내
          </h2>
          <p className="mt-2 text-[11px] leading-relaxed text-fg-subtle">
            {SITE_HOME_CONTENT_NOTICE}
          </p>
        </section>

        {/* Footer */}
        <footer className="rounded-xl border border-border-default bg-surface px-4 py-4 shadow-card sm:px-5">
          <p className="text-xs font-semibold text-fg">
            문의 및 개선 제안
          </p>
          <p className="mt-1.5 text-[11px] leading-relaxed text-fg-muted">
            서비스 관련 문의, 불편 사항, 기능 개선 아이디어를 받습니다. 오픈채팅
            또는 메일로 자유롭게 알려 주세요.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Link
              href={OPEN_CHAT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-primary/50 bg-primary-soft px-3 py-1.5 text-[11px] font-medium text-primary-text transition hover:bg-primary/10"
            >
              오픈채팅
            </Link>
            <button
              type="button"
              onClick={() => void onCopyEmail()}
              className="cursor-pointer rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-[11px] font-medium text-fg-muted transition hover:bg-surface-hover"
            >
              메일 주소 복사
            </button>
            {copyMessage ? (
              <span className="text-[11px] text-primary-text">{copyMessage}</span>
            ) : null}
          </div>
        </footer>
      </div>
    </main>
  );
}
