"use client";

import { QuestionReportButton } from "@/components/question-report-button";
import type { ReviewItem } from "@/lib/api";
import { answerList } from "@/lib/answer-value";

export function WorkbookReviewItems({
  items,
  itemIdPrefix,
}: {
  items: ReviewItem[];
  itemIdPrefix?: string;
}) {
  if (items.length === 0) {
    return (
      <p className="py-4 text-center text-sm text-fg-subtle">
        채점 결과가 없습니다.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-4">
      {items.map((item) => {
        const correctAnswers = answerList(item.correctAnswer);
        const selectedAnswers = answerList(item.selectedAnswer);

        return (
          <li
            key={item.questionId}
            id={itemIdPrefix ? `${itemIdPrefix}-${item.questionId}` : undefined}
            className="rounded-lg border border-border-default bg-surface-2 p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <p className="text-sm font-semibold text-fg">
                  {item.questionNumber}번.{" "}
                  <span className="font-normal">{item.questionDescription}</span>
                </p>
                <p className="mt-1 text-xs text-fg-subtle">
                  카테고리: {item.questionCategory} · 난이도: {item.difficulty}
                </p>
              </div>
              <span
                className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                  item.isCorrect
                    ? "bg-success-soft text-success"
                    : "bg-danger-soft text-danger"
                }`}
              >
                {item.isCorrect ? "정답" : "오답"}
              </span>
            </div>

            <ul className="mt-3 flex flex-col gap-1.5">
              {item.choices.map((choice, idx) => {
                const isCorrectChoice = correctAnswers.includes(choice);
                const isSelectedChoice = selectedAnswers.includes(choice);
                const isWrongSelection = isSelectedChoice && !item.isCorrect;

                return (
                  <li
                    key={`${item.questionId}-choice-${idx}`}
                    className={`rounded-lg border px-3 py-2 text-sm ${
                      isCorrectChoice
                        ? "border-success/50 bg-success-soft text-success font-medium"
                        : isWrongSelection
                          ? "border-danger/50 bg-danger-soft text-danger"
                          : "border-border-default bg-surface text-fg-muted"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs ${
                        isCorrectChoice
                          ? "border-success bg-success text-white"
                          : isWrongSelection
                            ? "border-danger bg-danger text-white"
                            : "border-border-strong text-fg-subtle"
                      }`}>
                        {idx + 1}
                      </span>
                      <span>{choice}</span>
                      {isCorrectChoice && (
                        <span className="ml-auto text-xs">✓ 정답</span>
                      )}
                      {isWrongSelection && (
                        <span className="ml-auto text-xs">✗ 선택</span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>

            {selectedAnswers.length === 0 ? (
              <p className="mt-2 text-xs text-warning">미응답 (오답 처리)</p>
            ) : null}
            {item.explanation ? (
              <p className="mt-3 rounded-lg border border-border-default bg-surface px-3 py-2 text-xs leading-relaxed text-fg-muted">
                해설: {item.explanation}
              </p>
            ) : null}
            <QuestionReportButton questionId={item.questionId} selected={item.selectedAnswer} />
          </li>
        );
      })}
    </ul>
  );
}
