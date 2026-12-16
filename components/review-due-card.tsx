"use client";

import { getApiErrorMessage, userApi } from "@/lib/api";
import { guestStartHref } from "@/lib/guest-quiz";
import { reviewDueLabel, type ReviewSummary } from "@/lib/review-schedule";
import { useAuthSnapshot } from "@/lib/use-auth";
import Link from "next/link";
import { useEffect, useState } from "react";

const REVIEW_PATH = "/Quiz?review=due";

export function ReviewDueCard() {
  const { isLoggedIn } = useAuthSnapshot();
  const [summary, setSummary] = useState<ReviewSummary | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "error" | "ready">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isLoggedIn) return;
    let cancelled = false;
    void userApi
      .getReviewSummary()
      .then((data) => {
        if (cancelled) return;
        setSummary(data);
        setState("ready");
      })
      .catch((err) => {
        if (cancelled) return;
        setError(getApiErrorMessage(err, "복습 현황을 불러오지 못했습니다."));
        setState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [isLoggedIn]);

  if (!isLoggedIn) {
    return (
      <article className="rounded-xl border border-border-default bg-surface p-4 shadow-card">
        <h2 className="text-sm font-semibold text-fg">오늘 복습</h2>
        <p className="mt-1 text-sm text-fg-muted">로그인하면 오늘 복습할 문항을 볼 수 있습니다.</p>
        <Link
          href={guestStartHref(REVIEW_PATH)}
          className="mt-3 inline-flex text-sm text-primary-text underline-offset-2 hover:underline"
        >
          로그인 후 풀기
        </Link>
      </article>
    );
  }

  const due = summary?.dueToday ?? 0;
  const label = state === "ready" ? reviewDueLabel(due) : "";

  return (
    <article className="rounded-xl border border-border-default bg-surface p-4 shadow-card">
      <h2 className="text-sm font-semibold text-fg">오늘 복습</h2>
      {state === "loading" || state === "idle" ? (
        <p className="mt-1 text-sm text-fg-muted">복습 문항을 확인하는 중입니다.</p>
      ) : null}
      {state === "error" ? <p className="mt-1 text-sm text-danger">{error}</p> : null}
      {state === "ready" && due <= 0 ? (
        <p className="mt-1 text-sm text-fg-muted">{label}</p>
      ) : null}
      {state === "ready" && due > 0 ? (
        <Link href={REVIEW_PATH} className="mt-2 inline-flex text-sm font-medium text-primary-text underline-offset-2 hover:underline">
          {label}
        </Link>
      ) : null}
    </article>
  );
}
