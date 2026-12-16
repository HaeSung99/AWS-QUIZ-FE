"use client";

import { RetryButton } from "@/components/retry-button";
import {
  getApiErrorMessage,
  isApiConfigured,
  userApi,
  type ExamSummary,
} from "@/lib/api";
import { AWS_CERTIFICATION_OPTIONS } from "@/lib/certifications";
import { guestStartHref } from "@/lib/guest-quiz";
import { useAuthSnapshot, useClientReady } from "@/lib/use-auth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

export default function ExamHomePage() {
  const { isLoggedIn } = useAuthSnapshot();
  const ready = useClientReady();
  const router = useRouter();
  const [certificationType, setCertificationType] = useState<string>(AWS_CERTIFICATION_OPTIONS[0]);
  const [exams, setExams] = useState<ExamSummary[]>([]);
  const [state, setState] = useState<"loading" | "error" | "ready">("loading");
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(false);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    if (!isLoggedIn || !isApiConfigured()) return;
    setState("loading");
    setError("");
    try {
      const data = await userApi.listExams();
      setExams(Array.isArray(data) ? data : []);
      setState("ready");
    } catch (err) {
      setError(getApiErrorMessage(err, "모의고사 기록을 불러오지 못했습니다."));
      setState("error");
    }
  }, [isLoggedIn]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!ready || isLoggedIn) return;
    router.replace(guestStartHref("/exam"));
  }, [ready, isLoggedIn, router]);

  if (!ready || !isLoggedIn) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-canvas px-4 text-fg">
        <p className="text-sm text-fg-muted">{ready ? "안내 페이지로 이동 중" : "확인 중"}</p>
      </main>
    );
  }

  const start = async () => {
    setStarting(true);
    setNotice("");
    try {
      const exam = await userApi.startExam(certificationType);
      if (exam.status === "in_progress" && Date.parse(exam.startedAt) < Date.now() - 15_000) {
        setNotice("진행 중인 모의고사를 이어갑니다.");
      }
      router.push(`/exam/${exam.id}`);
    } catch (err) {
      setNotice(getApiErrorMessage(err, "모의고사를 시작하지 못했습니다."));
    } finally {
      setStarting(false);
    }
  };

  const inProgress = exams.filter((exam) => exam.status === "in_progress");

  return (
    <main className="min-h-screen bg-canvas px-4 py-8 text-fg">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <header>
          <h1 className="text-2xl font-semibold">실전 모의고사</h1>
          <p className="mt-2 text-sm leading-relaxed text-fg-muted">
            자격증을 고르면 서버가 문항 수와 제한 시간을 정합니다. 같은 자격증의 진행 중 세션이 있으면 새로 만들지 않고 이어집니다.
          </p>
        </header>

        <section className="rounded-xl border border-border-default bg-surface p-5 shadow-card">
          <label className="text-sm font-medium" htmlFor="exam-cert">
            자격증
          </label>
          <select
            id="exam-cert"
            value={certificationType}
            onChange={(event) => setCertificationType(event.target.value)}
            className="mt-2 w-full rounded-lg border border-border-strong bg-canvas px-3 py-2 text-sm"
          >
            {AWS_CERTIFICATION_OPTIONS.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={starting}
            onClick={() => void start()}
            className="mt-3 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-fg disabled:opacity-60"
          >
            {starting ? "시작하는 중" : "모의고사 시작"}
          </button>
          {notice ? <p className="mt-2 text-sm text-warning">{notice}</p> : null}
        </section>

        {inProgress.length > 0 ? (
          <section className="rounded-xl border border-warning/40 bg-warning-soft p-5">
            <h2 className="text-sm font-semibold">이어 풀기</h2>
            <ul className="mt-2 flex flex-col gap-2">
              {inProgress.map((exam) => (
                <li key={exam.id}>
                  <Link href={`/exam/${exam.id}`} className="text-sm text-primary-text underline-offset-2 hover:underline">
                    {exam.certificationType} · {exam.questionCount}문항
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section>
          <h2 className="text-base font-semibold">내 모의고사 기록</h2>
          {state === "loading" ? <p className="mt-2 text-sm text-fg-muted">기록을 불러오는 중입니다.</p> : null}
          {state === "error" ? (
            <div className="mt-2 text-sm text-danger">
              <p>{error}</p>
              <RetryButton onRetry={() => void load()} />
            </div>
          ) : null}
          {state === "ready" && exams.length === 0 ? (
            <p className="mt-2 text-sm text-fg-muted">아직 모의고사 기록이 없습니다.</p>
          ) : null}
          <ul className="mt-3 flex flex-col gap-2">
            {exams.map((exam) => (
              <li key={exam.id} className="rounded-lg border border-border-default bg-surface px-4 py-3 text-sm">
                <Link href={`/exam/${exam.id}`} className="font-medium text-primary-text underline-offset-2 hover:underline">
                  {exam.certificationType}
                </Link>
                <p className="mt-1 text-fg-muted">
                  {exam.status === "submitted"
                    ? `제출 · ${exam.correctCount ?? "-"} / ${exam.totalCount} · 1000점 환산 ${exam.scaledScore ?? "-"}`
                    : "진행 중"}
                  {exam.timedOut ? " · 시간 초과" : ""}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
