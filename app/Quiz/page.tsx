"use client";

import { QuizPlayer } from "./quiz-player";
import { QuizResult } from "./quiz-result";
import { RetryButton } from "@/components/retry-button";
import {
  getApiErrorMessage,
  isApiConfigured,
  isUnauthorizedError,
  publicApi,
  userApi,
  type QuizGradeResult,
  type QuizMode,
  type QuizQuestion,
  type ReviewItem,
} from "@/lib/api";
import { readStoredUser, updateStoredUser } from "@/lib/auth-client";
import { buildGradeAnswers } from "@/lib/quiz-answers";
import {
  clearQuizProgress,
  quizProgressKey,
  readQuizProgress,
  writeQuizProgress,
} from "@/lib/quiz-progress";
import { safeReturnPath } from "@/lib/return-to";
import { useAuthSnapshot } from "@/lib/use-auth";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";

function scrollToReviewItem(questionId: string) {
  document
    .getElementById(`quiz-review-item-${questionId}`)
    ?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function quizMode(workbookId: string, isRecommended: boolean, isDaily: boolean): QuizMode {
  if (isDaily) return "daily";
  if (isRecommended) return "recommended";
  if (workbookId) return "workbook";
  return "category";
}

function QuizPageContent() {
  const searchParams = useSearchParams();
  const workbookId = searchParams.get("workbookId") ?? "";
  const category = searchParams.get("category")?.trim() ?? "";
  const isRecommendedMode = searchParams.get("recommended") === "weakness";
  const isDailyMode = searchParams.get("daily") === "true";
  const needsLogin = isRecommendedMode || isDailyMode;
  const { isLoggedIn, isAdmin } = useAuthSnapshot();
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loadState, setLoadState] = useState<"idle" | "loading" | "error" | "ready">("idle");
  const [loadError, setLoadError] = useState("");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [gradeResults, setGradeResults] = useState<QuizGradeResult[]>([]);
  const [gradeScore, setGradeScore] = useState({ score: 0, total: 0 });
  const [infoRevealByQuestion, setInfoRevealByQuestion] = useState<
    Record<string, { difficulty: boolean; category: boolean; hint: boolean }>
  >({});
  const [submitConfirmOpen, setSubmitConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isCategoryMode = !workbookId && Boolean(category);
  const hasTarget = Boolean(workbookId || category || isRecommendedMode || isDailyMode);
  const progressKey = quizProgressKey({
    workbookId,
    category,
    isRecommended: isRecommendedMode,
    isDaily: isDailyMode,
  });
  const progressReady = useRef(false);

  const loadQuestions = useCallback(async () => {
    if (!isApiConfigured() || !hasTarget || (needsLogin && !isLoggedIn)) return;
    progressReady.current = false;
    setLoadState("loading");
    setLoadError("");
    setMessage("");
    setQuestions([]);
    setAnswers({});
    setGradeResults([]);
    setGradeScore({ score: 0, total: 0 });
    setSubmitted(false);
    setCurrentIndex(0);
    try {
      const data = isDailyMode
        ? await userApi.getDailyQuestions(5)
        : isRecommendedMode
          ? await userApi.getRecommendedQuestions(20)
          : workbookId
            ? await publicApi.getWorkbookItems(workbookId)
            : await publicApi.getQuestionsByCategory(category, 20);
      const saved = readQuizProgress(window.sessionStorage, progressKey);
      const restored: Record<string, string> = {};
      if (saved) {
        for (const question of data) {
          const selected = saved.answers[question.id];
          if (selected && question.choices.includes(selected)) restored[question.id] = selected;
        }
      }
      setQuestions(data);
      setAnswers(restored);
      setCurrentIndex(data.length === 0 ? 0 : Math.min(saved?.currentIndex ?? 0, data.length - 1));
      setLoadState("ready");
      progressReady.current = true;
    } catch (error) {
      setLoadError(getApiErrorMessage(error, "문제 조회 실패"));
      setLoadState("error");
    }
  }, [workbookId, category, isRecommendedMode, isDailyMode, isLoggedIn, hasTarget, needsLogin, progressKey]);

  useEffect(() => {
    void loadQuestions();
  }, [loadQuestions]);

  useEffect(() => {
    if (!progressReady.current || submitted || questions.length === 0) return;
    try {
      if (Object.keys(answers).length === 0 && currentIndex === 0) {
        clearQuizProgress(window.sessionStorage, progressKey);
        return;
      }
      writeQuizProgress(window.sessionStorage, progressKey, { answers, currentIndex });
    } catch {
      /* 저장소를 쓸 수 없어도 풀이는 이어갑니다. */
    }
  }, [answers, currentIndex, submitted, questions.length, progressKey]);

  const questionById = useMemo(() => {
    const map = new Map<string, QuizQuestion>();
    for (const question of questions) map.set(question.id, question);
    return map;
  }, [questions]);

  const reviewItems = useMemo<ReviewItem[]>(
    () =>
      gradeResults.map((item) => {
        const question = questionById.get(item.questionId);
        return {
          questionId: item.questionId,
          questionNumber: question?.questionNumber ?? 0,
          questionDescription: question?.questionDescription ?? "",
          choices: question?.choices ?? [],
          difficulty: question?.difficulty ?? "미지정",
          questionCategory: question?.questionCategory ?? "미분류",
          selectedAnswer: item.selected,
          correctAnswer: item.correctAnswer,
          isCorrect: item.isCorrect,
          explanation: item.explanation,
        };
      }),
    [gradeResults, questionById],
  );

  const onSubmit = async () => {
    if (!isApiConfigured() || questions.length === 0) return;
    setIsSubmitting(true);
    try {
      const payload = buildGradeAnswers(questions, answers);
      const mode = quizMode(workbookId, isRecommendedMode, isDailyMode);
      const grade = isLoggedIn
        ? await userApi.recordWorkbookAttempt({
            workbookId: workbookId || undefined,
            mode,
            answers: payload,
          })
        : await publicApi.gradeQuiz(payload);
      const results = Array.isArray(grade.results) ? grade.results : [];
      setGradeResults(results);
      setGradeScore({
        score: Number(grade.correctCount ?? results.filter((item) => item.isCorrect).length),
        total: Number(grade.total ?? results.length),
      });
      try {
        clearQuizProgress(window.sessionStorage, progressKey);
      } catch {
        /* 채점 결과는 이미 받았으므로 저장소 삭제가 실패해도 화면은 넘어갑니다. */
      }
      progressReady.current = false;
      setSubmitted(true);
      const adminNote = grade.statsExcluded
        ? " 관리자 제출은 통계에 반영되지 않습니다."
        : "";
      setMessage(
        isLoggedIn
          ? `채점 완료${adminNote}`
          : "채점 완료 (로그인하지 않아 학습 기록에는 저장되지 않습니다)",
      );

      if (isLoggedIn && workbookId) {
        try {
          const data = await userApi.markWorkbookSolved(workbookId);
          const stored = readStoredUser();
          if (stored) {
            updateStoredUser({ ...stored, solvedWorkbookIds: data.solvedWorkbookIds });
          }
          setMessage(`채점 완료 및 풀이 완료 저장.${adminNote}`);
        } catch {
          setMessage(`채점은 완료됐지만 풀이 완료 저장은 실패.${adminNote}`);
        }
      }
    } catch (error) {
      if (isUnauthorizedError(error)) {
        setMessage("세션이 만료되어 서버에 저장하지 못했습니다. 다시 로그인 후 제출해주세요.");
      } else {
        setMessage(getApiErrorMessage(error, "채점에 실패했습니다."));
      }
    } finally {
      setIsSubmitting(false);
      setSubmitConfirmOpen(false);
    }
  };

  const returnTo = safeReturnPath(
    `/Quiz?${searchParams.toString()}`,
  );

  if (needsLogin && !isLoggedIn) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 text-fg">
        <p className="text-fg-muted">이 문제는 로그인 후 풀 수 있습니다.</p>
        <Link
          href={returnTo ? `/login?returnTo=${encodeURIComponent(returnTo)}` : "/login"}
          className="mt-4 text-sm text-primary-text underline-offset-2 hover:underline"
        >
          로그인하러 가기 →
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-canvas px-4 py-8 text-fg">
      <div className="mx-auto w-full max-w-3xl">
        {!hasTarget ? (
          <div className="rounded-lg border border-border-default bg-surface px-4 py-6 text-center text-sm text-fg-muted shadow-card">
            풀이 정보가 없습니다.
          </div>
        ) : loadState === "loading" || loadState === "idle" ? (
          <div className="rounded-lg border border-border-default bg-surface px-4 py-6 text-center text-sm text-fg-muted shadow-card">
            문제를 불러오는 중입니다.
          </div>
        ) : loadState === "error" ? (
          <div className="rounded-lg border border-danger/40 bg-danger-soft px-4 py-6 text-center text-sm text-fg shadow-card">
            <p>{loadError}</p>
            <RetryButton onRetry={() => void loadQuestions()} />
          </div>
        ) : questions.length === 0 ? (
          <div className="rounded-lg border border-border-default bg-surface px-4 py-6 text-center text-sm text-fg-muted shadow-card">
            <p>등록된 문제가 없습니다.</p>
            <RetryButton onRetry={() => void loadQuestions()} />
          </div>
        ) : submitted ? (
          <QuizResult
            items={reviewItems}
            score={gradeScore.score}
            total={gradeScore.total}
            message={message}
            onJump={scrollToReviewItem}
          />
        ) : (
          <QuizPlayer
            questions={questions}
            currentIndex={currentIndex}
            answers={answers}
            infoRevealByQuestion={infoRevealByQuestion}
            message={message}
            isDailyMode={isDailyMode}
            isRecommendedMode={isRecommendedMode}
            isCategoryMode={isCategoryMode}
            category={category}
            submitConfirmOpen={submitConfirmOpen}
            isSubmitting={isSubmitting}
            onSelectIndex={setCurrentIndex}
            onAnswer={(questionId, choice) =>
              setAnswers((prev) => ({ ...prev, [questionId]: choice }))
            }
            onToggleReveal={(questionId, field) =>
              setInfoRevealByQuestion((prev) => {
                const row = prev[questionId] ?? { difficulty: false, category: false, hint: false };
                return { ...prev, [questionId]: { ...row, [field]: !row[field] } };
              })
            }
            isLoggedIn={isLoggedIn}
            isAdmin={isAdmin}
            onSubmitConfirm={() => setSubmitConfirmOpen(true)}
            onCloseConfirm={() => setSubmitConfirmOpen(false)}
            onSubmit={() => void onSubmit()}
          />
        )}
        <Link
          href="/"
          className="mt-4 inline-block text-sm text-primary-text underline-offset-2 hover:underline"
        >
          ← 메인으로
        </Link>
      </div>
    </main>
  );
}

export default function QuizPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 text-fg">
          <p className="text-fg-muted">퀴즈 화면 준비 중...</p>
        </main>
      }
    >
      <QuizPageContent />
    </Suspense>
  );
}
