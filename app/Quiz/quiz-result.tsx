"use client";

import { WorkbookReviewItems } from "@/components/workbook-review-items";
import type { ReviewItem } from "@/lib/api";

export function QuizResult({
  items,
  score,
  total,
  message,
  onJump,
}: {
  items: ReviewItem[];
  score: number;
  total: number;
  message: string;
  onJump: (questionId: string) => void;
}) {
  const accuracy = total === 0 ? 0 : Number(((score / total) * 100).toFixed(1));

  return (
    <div className="rounded-lg border border-border-default bg-surface p-6 shadow-card">
      <h1 className="text-xl font-semibold tracking-tight text-fg">채점 결과</h1>
      <div className="mt-3 inline-flex min-w-[12rem] items-baseline gap-2 rounded-lg border-2 border-success/40 bg-success-soft px-4 py-3">
        <span className="text-xs font-medium uppercase tracking-wide text-success">총점</span>
        <span className="text-2xl font-bold tabular-nums text-success">
          {score}
          <span className="text-base font-semibold opacity-80"> / {total}</span>
        </span>
      </div>
      {message ? <p className="mt-2 text-sm text-warning">{message}</p> : null}
      <div className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-8 md:grid-cols-10">
        {items.map((item) => (
          <button
            key={item.questionId}
            type="button"
            title="클릭하면 아래 채점 상세로 이동"
            aria-label={`${item.questionNumber}번 ${item.isCorrect ? "정답" : "오답"}`}
            onClick={() => onJump(item.questionId)}
            className={`flex items-center justify-center gap-1 rounded-lg border-2 px-2 py-2 text-sm font-medium shadow-sm transition hover:scale-105 ${
              item.isCorrect
                ? "border-success/50 bg-success-soft text-success"
                : "border-danger/50 bg-danger-soft text-danger"
            }`}
          >
            <span>{item.questionNumber}</span>
            <span className="text-xs" aria-hidden="true">
              {item.isCorrect ? "✓" : "✗"}
            </span>
          </button>
        ))}
      </div>
      <div className="mt-6 rounded-xl border border-border-default bg-surface-2">
        <div className="border-b border-border-default px-4 py-3">
          <h2 className="text-sm font-semibold text-fg">채점 상세</h2>
          <p className="mt-1 text-xs text-fg-muted">
            이번 제출 · {score}/{total} 문항 정답 ({accuracy}%)
          </p>
        </div>
        <div className="px-4 py-4">
          <WorkbookReviewItems items={items} itemIdPrefix="quiz-review-item" />
        </div>
      </div>
    </div>
  );
}
