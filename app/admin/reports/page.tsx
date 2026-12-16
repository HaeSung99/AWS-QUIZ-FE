"use client";

import { showToast } from "@/components/toast";
import {
  adminApi,
  getApiErrorMessage,
  type QuestionReport,
  type QuestionReportStatus,
} from "@/lib/api";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

const TABS: { status: QuestionReportStatus; label: string }[] = [
  { status: "open", label: "미처리" },
  { status: "fixed", label: "수정함" },
  { status: "dismissed", label: "기각" },
];

function showSelected(value: QuestionReport["selectedAnswer"]) {
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "string" && value.startsWith("[")) {
    try {
      const parsed = JSON.parse(value) as unknown;
      if (Array.isArray(parsed)) return parsed.map(String).join(", ");
    } catch {
      return value;
    }
  }
  return value ? String(value) : "";
}

const REASON_LABEL: Record<string, string> = {
  wrong_answer: "정답이 틀림",
  wrong_choices: "보기가 틀림",
  wrong_explanation: "해설이 틀림",
  typo: "오탈자",
  other: "기타",
};

export default function AdminReportsPage() {
  const [status, setStatus] = useState<QuestionReportStatus>("open");
  const [reports, setReports] = useState<QuestionReport[]>([]);
  const [error, setError] = useState("");
  const [memoById, setMemoById] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await adminApi.listQuestionReports(status);
      const list = Array.isArray(data) ? data : [];
      setReports(list);
      setMemoById(Object.fromEntries(list.map((report) => [report.id, report.adminMemo ?? ""])));
    } catch (err) {
      setReports([]);
      setError(getApiErrorMessage(err, "신고를 불러오지 못했습니다."));
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    void load();
  }, [load]);

  const openQuestion = async (questionId: string) => {
    try {
      const workbooks = await adminApi.getWorkbooks();
      for (const workbook of workbooks) {
        const items = await adminApi.getWorkbookItems(workbook.id);
        if (items.some((item) => item.id === questionId)) {
          window.location.assign(`/admin/workbook?workbookId=${encodeURIComponent(workbook.id)}&itemId=${encodeURIComponent(questionId)}`);
          return;
        }
      }
      showToast("이 문항이 속한 문제집을 찾지 못했습니다.", "warning");
    } catch (err) {
      showToast(getApiErrorMessage(err, "문항을 찾지 못했습니다."), "error");
    }
  };

  const update = async (report: QuestionReport, next: QuestionReportStatus) => {
    try {
      await adminApi.updateQuestionReport(report.id, {
        status: next,
        adminMemo: memoById[report.id] ?? "",
      });
      showToast("신고 상태를 바꿨습니다.", "success");
      await load();
    } catch (err) {
      showToast(getApiErrorMessage(err, "상태를 바꾸지 못했습니다."), "error");
    }
  };

  return (
    <div>
      <h2 className="text-lg font-semibold text-fg">신고함</h2>
      <div className="mt-3 flex flex-wrap gap-2" role="tablist" aria-label="신고 상태">
        {TABS.map((tab) => (
          <button
            key={tab.status}
            type="button"
            role="tab"
            aria-selected={status === tab.status}
            onClick={() => setStatus(tab.status)}
            className={`rounded-lg border px-3 py-1.5 text-sm ${
              status === tab.status
                ? "border-primary bg-primary-soft text-fg"
                : "border-border-strong text-fg-muted"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {loading ? <p className="mt-4 text-sm text-fg-muted">불러오는 중입니다.</p> : null}
      {error ? <p className="mt-4 text-sm text-danger">{error}</p> : null}
      {!loading && !error && reports.length === 0 ? (
        <p className="mt-4 text-sm text-fg-muted">이 상태의 신고가 없습니다.</p>
      ) : null}
      <ul className="mt-4 flex flex-col gap-3">
        {reports.map((report) => (
          <li key={report.id} className="rounded-lg border border-border-default bg-surface p-4 shadow-card">
            <p className="text-sm font-medium text-fg">
              {REASON_LABEL[report.reason] ?? report.reason}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-fg-muted">{report.body || "내용 없음"}</p>
            <p className="mt-1 text-xs text-fg-subtle">
              문항 {report.questionId}
              {showSelected(report.selectedAnswer)
                ? ` · 선택 ${showSelected(report.selectedAnswer)}`
                : ""}
            </p>
            <label className="mt-3 block text-xs text-fg-muted" htmlFor={`memo-${report.id}`}>
              메모
            </label>
            <textarea
              id={`memo-${report.id}`}
              value={memoById[report.id] ?? ""}
              onChange={(event) =>
                setMemoById((prev) => ({ ...prev, [report.id]: event.target.value }))
              }
              rows={2}
              className="mt-1 w-full rounded-lg border border-border-strong bg-canvas px-3 py-2 text-sm"
            />
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void openQuestion(report.questionId)}
                className="rounded-lg border border-border-strong px-2.5 py-1 text-xs"
              >
                문항 바로가기
              </button>
              {TABS.filter((tab) => tab.status !== report.status).map((tab) => (
                <button
                  key={tab.status}
                  type="button"
                  onClick={() => void update(report, tab.status)}
                  className="rounded-lg bg-primary px-2.5 py-1 text-xs text-primary-fg"
                >
                  {tab.label}으로
                </button>
              ))}
              <Link href="/admin/workbook" className="px-2 py-1 text-xs text-primary-text underline-offset-2 hover:underline">
                문제집 관리
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
