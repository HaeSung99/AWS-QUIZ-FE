"use client";

import { QuizPlayer } from "@/app/Quiz/quiz-player";
import { RetryButton } from "@/components/retry-button";
import { QuestionReportButton } from "@/components/question-report-button";
import {
  getApiErrorMessage,
  userApi,
  type ExamDetail,
  type ExamSubmitResponse,
  type QuizQuestion,
} from "@/lib/api";
import { answerList, toggleChoice, type StoredAnswer } from "@/lib/answer-value";
import { formatRemaining, remainingMs } from "@/lib/exam-time";
import { buildGradeAnswers } from "@/lib/quiz-answers";
import { clearQuizProgress, quizProgressKey, readQuizProgress, writeQuizProgress } from "@/lib/quiz-progress";
import { guestStartHref } from "@/lib/guest-quiz";
import { useAuthSnapshot, useClientReady } from "@/lib/use-auth";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

function examQuestionKey(examId: string) {
  return `aws-quiz-exam-questions:${examId}`;
}

function readExamQuestions(examId: string): QuizQuestion[] {
  try {
    const raw = window.sessionStorage.getItem(examQuestionKey(examId));
    const parsed = raw ? (JSON.parse(raw) as QuizQuestion[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeExamQuestions(examId: string, questions: QuizQuestion[]) {
  try {
    window.sessionStorage.setItem(examQuestionKey(examId), JSON.stringify(questions));
  } catch {
    /* 문항 문구가 없어도 정오답은 보여 줍니다. */
  }
}

export default function ExamPlayPage() {
  const params = useParams<{ id: string }>();
  const examId = params.id;
  const { isLoggedIn, isAdmin } = useAuthSnapshot();
  const ready = useClientReady();
  const router = useRouter();
  const [exam, setExam] = useState<ExamDetail | null>(null);
  const [result, setResult] = useState<ExamSubmitResponse | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, StoredAnswer>>({});
  const [flagged, setFlagged] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [infoReveal, setInfoReveal] = useState<
    Record<string, { difficulty: boolean; category: boolean; hint: boolean }>
  >({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(() => Date.now());
  const progressReady = useRef(false);
  const progressKey = quizProgressKey({ examId });

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    progressReady.current = false;
    try {
      const data = await userApi.getExam(examId);
      setExam(data);
      if (data.status === "submitted") {
        const remembered = data.questions?.length ? data.questions : readExamQuestions(examId);
        setQuestions(remembered);
        const total = data.totalCount;
        const correct = data.correctCount ?? 0;
        setResult({
          id: data.id,
          total,
          correctCount: correct,
          accuracy:
            data.accuracy ??
            (total > 0 ? Number(((correct / total) * 100).toFixed(1)) : 0),
          scaledScore: data.scaledScore ?? 0,
          scaledScoreMax: data.scaledScoreMax ?? 1000,
          scoringNote: data.scoringNote ?? "",
          timedOut: data.timedOut,
          domainScores: data.domainScores ?? [],
          results: data.results ?? [],
          statsExcluded: data.statsExcluded,
        });
        setLoading(false);
        return;
      }
      const list = data.questions ?? [];
      writeExamQuestions(examId, list);
      const saved = readQuizProgress(window.sessionStorage, progressKey);
      const restored: Record<string, StoredAnswer> = {};
      if (saved) {
        for (const question of list) {
          const limit = Math.max(1, question.answerCount ?? 1);
          const kept = answerList(saved.answers[question.id])
            .filter((choice) => question.choices.includes(choice))
            .slice(0, limit);
          if (kept.length === 0) continue;
          restored[question.id] = limit <= 1 ? kept[0] : kept;
        }
      }
      setQuestions(list);
      setAnswers(restored);
      setFlagged((saved?.flagged ?? []).filter((id) => list.some((question) => question.id === id)));
      setCurrentIndex(list.length === 0 ? 0 : Math.min(saved?.currentIndex ?? 0, list.length - 1));
      setLoading(false);
      progressReady.current = true;
    } catch (err) {
      setError(getApiErrorMessage(err, "모의고사를 불러오지 못했습니다."));
      setLoading(false);
    }
  }, [examId, progressKey]);

  useEffect(() => {
    if (!isLoggedIn) return;
    void load();
  }, [isLoggedIn, load]);

  useEffect(() => {
    if (!exam || exam.status !== "in_progress") return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [exam]);

  useEffect(() => {
    if (!progressReady.current || result || questions.length === 0) return;
    try {
      if (Object.keys(answers).length === 0 && currentIndex === 0 && flagged.length === 0) {
        clearQuizProgress(window.sessionStorage, progressKey);
        return;
      }
      writeQuizProgress(window.sessionStorage, progressKey, { answers, currentIndex, flagged });
    } catch {
      /* 저장소가 없어도 풀이는 계속합니다. */
    }
  }, [answers, currentIndex, flagged, result, questions.length, progressKey]);

  const left = exam ? remainingMs(exam.deadlineAt, now) : 0;
  const timedOut = exam?.status === "in_progress" && left === 0;

  const questionById = useMemo(() => {
    const map = new Map(questions.map((question) => [question.id, question]));
    return map;
  }, [questions]);

  const submit = async () => {
    setSubmitting(true);
    try {
      const payload = buildGradeAnswers(questions, answers);
      const graded = await userApi.submitExam(examId, payload);
      try {
        clearQuizProgress(window.sessionStorage, progressKey);
      } catch {
        /* 결과는 이미 받았습니다. */
      }
      progressReady.current = false;
      setResult(graded);
      setConfirmOpen(false);
    } catch (err) {
      setMessage(getApiErrorMessage(err, "제출하지 못했습니다."));
      setConfirmOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (!ready || isLoggedIn) return;
    router.replace(guestStartHref(`/exam/${examId}`));
  }, [ready, isLoggedIn, examId, router]);

  if (!ready || !isLoggedIn) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-canvas px-4 text-fg">
        <p className="text-sm text-fg-muted">{ready ? "안내 페이지로 이동 중" : "확인 중"}</p>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-canvas px-4 py-8 text-fg">
        <p className="text-sm text-fg-muted">모의고사를 불러오는 중입니다.</p>
      </main>
    );
  }

  if (error || !exam) {
    return (
      <main className="min-h-screen bg-canvas px-4 py-8 text-fg">
        <p className="text-sm text-danger">{error || "모의고사를 찾을 수 없습니다."}</p>
        <RetryButton onRetry={() => void load()} />
      </main>
    );
  }

  if (result) {
    return (
      <main className="min-h-screen bg-canvas px-4 py-8 text-fg">
        <div className="mx-auto w-full max-w-3xl">
          <h1 className="text-2xl font-semibold">{exam.certificationType} 결과</h1>
          <p className="mt-3 text-3xl font-bold tabular-nums">
            {result.correctCount}
            <span className="text-lg font-medium text-fg-muted"> / {result.total}</span>
          </p>
          <p className="mt-2 text-lg font-semibold tabular-nums">
            {result.scaledScore} / {result.scaledScoreMax}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-fg-muted">{result.scoringNote}</p>
          {result.timedOut ? <p className="mt-2 text-sm text-warning">시간 초과로 제출되었습니다.</p> : null}
          {result.statsExcluded ? (
            <p className="mt-2 text-sm text-warning">관리자 제출은 통계에 반영되지 않습니다.</p>
          ) : null}
          <div className="mt-5 flex flex-col gap-2">
            {result.domainScores.map((domain) => (
              <div key={domain.category}>
                <div className="flex justify-between text-xs text-fg-muted">
                  <span>{domain.category}</span>
                  <span>
                    {domain.correctCount}/{domain.total} · {domain.accuracy}%
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-2">
                  <div className="h-full bg-primary" style={{ width: `${Math.max(0, Math.min(100, domain.accuracy))}%` }} />
                </div>
              </div>
            ))}
          </div>
          <ul className="mt-6 flex flex-col gap-3">
            {result.results.map((item, index) => {
              const question = questionById.get(item.questionId);
              return (
                <li key={item.questionId} className="rounded-lg border border-border-default bg-surface p-4">
                  <p className="text-sm font-medium">
                    {question?.questionNumber ?? index + 1}번 · {item.isCorrect ? "정답" : "오답"}
                  </p>
                  <p className="mt-1 text-sm text-fg-muted">{question?.questionDescription}</p>
                  <p className="mt-2 text-xs text-fg-subtle">
                    내 답: {answerList(item.selected).join(", ") || "미응답"} · 정답:{" "}
                    {answerList(item.correctAnswer).join(", ")}
                  </p>
                  {item.explanation ? <p className="mt-2 text-xs leading-relaxed text-fg-muted">해설: {item.explanation}</p> : null}
                  <QuestionReportButton questionId={item.questionId} selected={item.selected} />
                </li>
              );
            })}
          </ul>
          <Link href="/exam" className="mt-6 inline-flex text-sm text-primary-text underline-offset-2 hover:underline">
            기록 목록
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-canvas px-4 py-8 text-fg">
      <div className="mx-auto w-full max-w-3xl">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium">{exam.certificationType}</p>
          <p className={`text-sm font-semibold tabular-nums ${timedOut ? "text-danger" : "text-fg"}`} aria-live="polite">
            {timedOut ? "시간 초과" : `남은 시간 ${formatRemaining(left)}`}
          </p>
        </div>
        {exam.questionCount < exam.requestedCount ? (
          <p className="mb-3 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-fg">
            요청한 {exam.requestedCount}문항 중 공개된 {exam.questionCount}문항만 출제되었습니다.
          </p>
        ) : null}
        <QuizPlayer
          questions={questions}
          currentIndex={currentIndex}
          answers={answers}
          infoRevealByQuestion={infoReveal}
          message={message}
          isDailyMode={false}
          isRecommendedMode={false}
          isCategoryMode={false}
          category=""
          isLoggedIn={isLoggedIn}
          isAdmin={isAdmin}
          hideAssist
          flaggedIds={flagged}
          onToggleFlag={(questionId) =>
            setFlagged((prev) =>
              prev.includes(questionId) ? prev.filter((id) => id !== questionId) : [...prev, questionId],
            )
          }
          submitConfirmOpen={confirmOpen}
          isSubmitting={submitting}
          onSelectIndex={setCurrentIndex}
          onAnswer={(questionId, choice) =>
            setAnswers((prev) => {
              const question = questions.find((row) => row.id === questionId);
              return { ...prev, [questionId]: toggleChoice(prev[questionId], choice, question?.answerCount ?? 1) };
            })
          }
          onToggleReveal={(questionId, field) =>
            setInfoReveal((prev) => {
              const row = prev[questionId] ?? { difficulty: false, category: false, hint: false };
              return { ...prev, [questionId]: { ...row, [field]: !row[field] } };
            })
          }
          onSubmitConfirm={() => setConfirmOpen(true)}
          onCloseConfirm={() => setConfirmOpen(false)}
          onSubmit={() => void submit()}
        />
      </div>
    </main>
  );
}
