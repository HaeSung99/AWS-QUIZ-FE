"use client";

import type { QuizQuestion } from "@/lib/api";
import { useCallback, useEffect } from "react";

type QuestionInfoReveal = {
  difficulty: boolean;
  category: boolean;
  hint: boolean;
};

const defaultReveal: QuestionInfoReveal = {
  difficulty: false,
  category: false,
  hint: false,
};

export function QuizPlayer({
  questions,
  currentIndex,
  answers,
  infoRevealByQuestion,
  message,
  isDailyMode,
  isRecommendedMode,
  isCategoryMode,
  category,
  submitConfirmOpen,
  isSubmitting,
  onSelectIndex,
  onAnswer,
  onToggleReveal,
  onSubmitConfirm,
  onCloseConfirm,
  onSubmit,
}: {
  questions: QuizQuestion[];
  currentIndex: number;
  answers: Record<string, string>;
  infoRevealByQuestion: Record<string, QuestionInfoReveal>;
  message: string;
  isDailyMode: boolean;
  isRecommendedMode: boolean;
  isCategoryMode: boolean;
  category: string;
  submitConfirmOpen: boolean;
  isSubmitting: boolean;
  onSelectIndex: (index: number) => void;
  onAnswer: (questionId: string, choice: string) => void;
  onToggleReveal: (questionId: string, field: keyof QuestionInfoReveal) => void;
  onSubmitConfirm: () => void;
  onCloseConfirm: () => void;
  onSubmit: () => void;
}) {
  const currentQuestion = questions[currentIndex] ?? null;
  const currentInfoReveal = currentQuestion
    ? (infoRevealByQuestion[currentQuestion.id] ?? defaultReveal)
    : defaultReveal;
  const unansweredCount = questions.reduce((count, question) => (answers[question.id] ? count : count + 1), 0);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (submitConfirmOpen || !currentQuestion) return;
      if (e.key === "ArrowLeft" && currentIndex > 0) {
        onSelectIndex(Math.max(0, currentIndex - 1));
        return;
      }
      if (e.key === "ArrowRight" && currentIndex < questions.length - 1) {
        onSelectIndex(Math.min(questions.length - 1, currentIndex + 1));
        return;
      }
      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= (currentQuestion.choices?.length ?? 0)) {
        const choice = currentQuestion.choices[num - 1];
        if (choice) onAnswer(currentQuestion.id, choice);
      }
    },
    [submitConfirmOpen, currentQuestion, currentIndex, questions.length, onSelectIndex, onAnswer],
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  useEffect(() => {
    if (!submitConfirmOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) onCloseConfirm();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [submitConfirmOpen, isSubmitting, onCloseConfirm]);

  if (!currentQuestion) return null;

  return (
    <div className="rounded-lg border border-border-default bg-surface p-6 shadow-card">
      <div className="mb-4">
        <div className="flex items-center justify-between text-xs text-fg-muted">
          <span>
            {isDailyMode ? "오늘의 문제 · " : ""}
            {isRecommendedMode ? "AI 추천 약점 문제 · " : ""}
            {isCategoryMode ? `유형: ${category} · ` : ""}
            {currentIndex + 1} / {questions.length}
          </span>
          <span className="tabular-nums">
            {Math.round(((currentIndex + 1) / questions.length) * 100)}%
          </span>
        </div>
        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-surface-2">
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
          />
        </div>
      </div>

      <div className="mb-4 flex flex-wrap gap-1.5">
        {questions.map((question, idx) => {
          const isAnswered = Boolean(answers[question.id]);
          const isCurrent = idx === currentIndex;
          return (
            <button
              key={question.id}
              type="button"
              onClick={() => onSelectIndex(idx)}
              className={`h-8 w-8 rounded-lg text-xs font-medium transition ${
                isCurrent
                  ? "bg-primary text-primary-fg"
                  : isAnswered
                    ? "border border-primary/30 bg-primary-soft text-primary-text"
                    : "border border-border-default bg-surface-2 text-fg-muted hover:border-primary/50"
              }`}
              title={`${idx + 1}번 문제${isAnswered ? " (답변함)" : ""}`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      <h1 className="mt-1 text-lg font-semibold">{currentQuestion.questionNumber}번.</h1>
      <p className="mt-2 text-base font-normal leading-relaxed text-fg">
        {currentQuestion.questionDescription}
      </p>

      <div className="mt-2 flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={() => onToggleReveal(currentQuestion.id, "difficulty")}
          className="cursor-pointer rounded-lg border border-border-strong bg-surface px-2.5 py-1 text-[11px] text-fg-muted transition hover:bg-surface-hover"
        >
          {currentInfoReveal.difficulty ? "난이도 숨기기" : "난이도 보기"}
        </button>
        <button
          type="button"
          onClick={() => onToggleReveal(currentQuestion.id, "category")}
          className="cursor-pointer rounded-lg border border-border-strong bg-surface px-2.5 py-1 text-[11px] text-fg-muted transition hover:bg-surface-hover"
        >
          {currentInfoReveal.category ? "유형 숨기기" : "유형 보기"}
        </button>
      </div>
      {currentInfoReveal.difficulty ? (
        <p className="mt-2 text-right text-xs text-fg-muted">난이도: {currentQuestion.difficulty}</p>
      ) : null}
      {currentInfoReveal.category ? (
        <p className="mt-1 text-right text-xs text-fg-muted">유형: {currentQuestion.questionCategory}</p>
      ) : null}
      {!isDailyMode && currentQuestion.recommendReason ? (
        <p className="mt-2 rounded-lg border border-ai/40 bg-ai-soft px-3 py-2 text-xs leading-relaxed text-ai">
          추천 이유: {currentQuestion.recommendReason}
          {typeof currentQuestion.similarity === "number"
            ? ` · 유사도 ${(currentQuestion.similarity * 100).toFixed(1)}%`
            : ""}
        </p>
      ) : null}

      <div className="mt-4 flex flex-col gap-2">
        {currentQuestion.choices.map((choice, idx) => {
          const isSelected = answers[currentQuestion.id] === choice;
          return (
            <button
              key={`${choice}-${idx}`}
              type="button"
              onClick={() => onAnswer(currentQuestion.id, choice)}
              aria-pressed={isSelected}
              className={`cursor-pointer rounded-lg border px-3 py-2.5 text-left text-sm transition hover:translate-y-[-1px] ${
                isSelected
                  ? "border-primary bg-primary-soft"
                  : "border-border-strong bg-surface hover:border-primary/50 hover:bg-surface-hover"
              }`}
            >
              <span className="flex items-center gap-2">
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs font-medium ${
                    isSelected
                      ? "border-primary bg-primary text-primary-fg"
                      : "border-border-strong text-fg-muted"
                  }`}
                >
                  {idx + 1}
                </span>
                <span className={isSelected ? "font-medium text-fg" : "text-fg"}>{choice}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex justify-start">
        <button
          type="button"
          onClick={() => onToggleReveal(currentQuestion.id, "hint")}
          className="cursor-pointer rounded-lg border border-border-strong bg-surface px-2.5 py-1 text-[11px] text-fg-muted transition hover:bg-surface-hover"
        >
          {currentInfoReveal.hint ? "힌트 숨기기" : "힌트 보기"}
        </button>
      </div>
      {currentInfoReveal.hint ? (
        <p className="mt-2 text-left text-xs leading-relaxed text-warning">
          힌트: {currentQuestion.hint?.trim() ? currentQuestion.hint : "이 문제에는 등록된 힌트가 없습니다."}
        </p>
      ) : null}
      {message ? <p className="mt-2 text-sm text-warning">{message}</p> : null}

      {submitConfirmOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isSubmitting) onCloseConfirm();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="submit-confirm-title"
            className="w-full max-w-md rounded-xl border border-border-default bg-surface p-5 shadow-elevated"
          >
            <h2 id="submit-confirm-title" className="text-lg font-semibold text-fg">
              제출 확인
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-fg-muted">
              이대로 제출하시겠습니까? 제출 후에는 아래 채점 상세에서 문항별 정오답과 해설을 확인할 수
              있습니다.
            </p>
            <p className="mt-3 rounded-lg border border-primary/40 bg-primary-soft px-3 py-2 text-sm font-medium text-primary-text">
              최초 제출만 정답률로 집계됩니다.
            </p>
            {unansweredCount > 0 ? (
              <p className="mt-3 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-warning">
                아직 답하지 않은 문제가 {unansweredCount}개 있습니다. 미응답은 오답으로 채점됩니다.
              </p>
            ) : null}
            <p className="mt-3 text-xs leading-relaxed text-fg-subtle">
              문제집 통계(평균 정답률)에는 회원별 이 문제집의 최초 제출 점수만 집계됩니다. 같은 문제집을
              다시 제출해도 정답률 통계는 바뀌지 않습니다.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onCloseConfirm}
                className="cursor-pointer rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-fg-muted transition hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-50"
              >
                취소
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onSubmit}
                className="cursor-pointer rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-fg transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? "제출 중…" : "제출하기"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <div className="mt-5 grid grid-cols-3 items-center gap-2">
        <div className="flex justify-start">
          {currentIndex > 0 ? (
            <button
              type="button"
              onClick={() => onSelectIndex(Math.max(0, currentIndex - 1))}
              className="cursor-pointer rounded-lg border border-border-strong px-3 py-2 text-sm transition hover:bg-surface-hover"
            >
              ← 이전
            </button>
          ) : null}
        </div>
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onSubmitConfirm}
            disabled={isSubmitting}
            className="cursor-pointer rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-fg transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            제출하기
          </button>
        </div>
        <div className="flex justify-end">
          {currentIndex < questions.length - 1 ? (
            <button
              type="button"
              onClick={() => onSelectIndex(Math.min(questions.length - 1, currentIndex + 1))}
              className="cursor-pointer rounded-lg border border-border-strong px-3 py-2 text-sm transition hover:bg-surface-hover"
            >
              다음 →
            </button>
          ) : null}
        </div>
      </div>
      <p className="mt-4 text-center text-[10px] text-fg-subtle">
        단축키: 숫자 1~{currentQuestion.choices?.length ?? 5}로 보기 선택, ←/→로 이전/다음
      </p>
    </div>
  );
}
