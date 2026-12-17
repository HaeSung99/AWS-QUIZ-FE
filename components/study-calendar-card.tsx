"use client";

import { getApiErrorMessage, userApi } from "@/lib/api";
import { RetryButton } from "@/components/retry-button";
import {
  buildMonthGrid,
  canGoNextMonth,
  currentKstMonth,
  formatMonthTitle,
  formatStudyDetail,
  kstTodayIso,
  shiftMonth,
  streakCopy,
  type StudyCalendarMonth,
} from "@/lib/study-calendar";
import { useEffect, useState } from "react";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

const tierClass: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "bg-surface-2 text-fg",
  1: "bg-primary/15 text-fg",
  2: "bg-primary/35 text-fg",
  3: "bg-primary/55 text-fg",
  4: "bg-primary text-primary-fg",
};

export function StudyCalendarCard() {
  const [month, setMonth] = useState(() => currentKstMonth());
  const [data, setData] = useState<StudyCalendarMonth | null>(null);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const today = kstTodayIso();

  useEffect(() => {
    let cancelled = false;
    void userApi
      .getStudyCalendar(month)
      .then((next) => {
        if (cancelled) return;
        setData(next);
        setError("");
      })
      .catch((err) => {
        if (cancelled) return;
        setError(getApiErrorMessage(err, "학습 달력을 불러오지 못했습니다."));
      });
    return () => {
      cancelled = true;
    };
  }, [month, reloadKey]);

  const loading = !error && data?.month !== month;
  const cells = buildMonthGrid(month, data?.month === month ? data.days : []);
  const selectedCell = cells.find((cell) => cell.date === selected && cell.inMonth);
  const detail = selectedCell
    ? formatStudyDetail(selectedCell.date, selectedCell.count)
    : "날짜를 선택하면 그날의 풀이 수를 볼 수 있습니다.";

  return (
    <section className="rounded-xl border border-border-default bg-surface p-4 shadow-card" aria-label="학습 달력">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          aria-label="이전 달"
          onClick={() => {
            setSelected(null);
            setMonth((current) => shiftMonth(current, -1));
          }}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-strong text-sm text-fg hover:bg-surface-hover"
        >
          &lt;
        </button>
        <h2 className="text-sm font-semibold text-fg">{formatMonthTitle(month)}</h2>
        <button
          type="button"
          aria-label="다음 달"
          disabled={!canGoNextMonth(month)}
          onClick={() => {
            setSelected(null);
            setMonth((current) => shiftMonth(current, 1));
          }}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-strong text-sm text-fg hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-40"
        >
          &gt;
        </button>
      </div>
      <p className="mt-3 text-sm font-medium text-fg">
        {data?.month === month ? streakCopy(data.currentStreak) : "학습 기록을 확인하는 중입니다"}
      </p>
      <p className="mt-1 text-xs text-fg-muted">
        {data?.month === month
          ? `이번 달 ${data.totalCount}문제 · ${data.activeDays}일 학습`
          : "이번 달 기록을 불러오는 중입니다"}
      </p>
      {error ? (
        <div className="mt-3 text-sm text-danger">
          <p>{error}</p>
          <RetryButton onRetry={() => setReloadKey((value) => value + 1)} />
        </div>
      ) : (
        <>
          <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[11px] text-fg-subtle" aria-hidden="true">
            {WEEKDAYS.map((label) => (
              <span key={label}>{label}</span>
            ))}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {cells.map((cell, index) => {
              if (!cell.inMonth) {
                return <span key={`pad-${index}`} className="aspect-square" aria-hidden="true" />;
              }
              const isToday = cell.date === today;
              const isSelected = cell.date === selected;
              return (
                <button
                  key={cell.date}
                  type="button"
                  aria-current={isToday ? "date" : undefined}
                  aria-label={formatStudyDetail(cell.date, cell.count)}
                  onMouseEnter={() => setSelected(cell.date)}
                  onFocus={() => setSelected(cell.date)}
                  onClick={() => setSelected(cell.date)}
                  className={`flex aspect-square flex-col items-center justify-center rounded-md leading-none ${tierClass[cell.tier]} ${
                    isToday ? "ring-2 ring-fg ring-offset-1 ring-offset-surface" : ""
                  } ${isSelected ? "outline outline-2 outline-offset-1 outline-primary" : ""}`}
                >
                  <span className="text-[11px] font-medium">{cell.day}</span>
                  {cell.count > 0 ? (
                    <span className={`mt-0.5 text-[10px] font-semibold tabular-nums ${cell.tier === 4 ? "text-primary-fg" : "text-primary-text"}`}>
                      {cell.count}
                    </span>
                  ) : (
                    <span className="mt-0.5 text-[10px] opacity-0" aria-hidden="true">
                      0
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <p className="mt-3 min-h-5 text-xs text-fg-muted" aria-live="polite">
            {loading ? "불러오는 중" : detail}
          </p>
        </>
      )}
    </section>
  );
}
