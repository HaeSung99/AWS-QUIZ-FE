"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Modal } from "@/components/modal";
import { getApiErrorMessage, userApi, type QuestionReportReason } from "@/lib/api";
import { answerList, type StoredAnswer } from "@/lib/answer-value";
import { isAxiosError } from "axios";
import { safeReturnPath } from "@/lib/return-to";
import { useAuthSnapshot } from "@/lib/use-auth";

const REASONS: { value: QuestionReportReason; label: string }[] = [
  { value: "wrong_answer", label: "정답이 틀림" },
  { value: "wrong_choices", label: "보기가 틀림" },
  { value: "wrong_explanation", label: "해설이 틀림" },
  { value: "typo", label: "오탈자" },
  { value: "other", label: "기타" },
];

export function QuestionReportButton({
  questionId,
  selected,
}: {
  questionId: string;
  selected: StoredAnswer | null | undefined;
}) {
  const { isLoggedIn } = useAuthSnapshot();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<QuestionReportReason>("wrong_answer");
  const [body, setBody] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const here = safeReturnPath(`${pathname}?${searchParams.toString()}`) || "/";

  if (!isLoggedIn) {
    return (
      <Link
        href={`/login?returnTo=${encodeURIComponent(here)}`}
        className="text-xs text-fg-muted underline-offset-2 hover:underline"
      >
        로그인 후 신고
      </Link>
    );
  }

  const submit = async () => {
    setSending(true);
    setMessage("");
    const picked = answerList(selected);
    try {
      await userApi.reportQuestion({
        questionId,
        reason,
        body: body.trim(),
        selected: picked.length === 0 ? null : picked.length === 1 ? picked[0] : picked,
      });
      setOpen(false);
      setBody("");
      setMessage("신고를 보냈습니다.");
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 409) {
        setMessage("오늘 이미 신고한 문항입니다");
      } else {
        setMessage(getApiErrorMessage(error, "신고를 보내지 못했습니다."));
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => {
          setMessage("");
          setOpen(true);
        }}
        className="cursor-pointer rounded-lg border border-border-strong px-2.5 py-1 text-xs text-fg-muted hover:bg-surface-hover"
      >
        신고
      </button>
      {message && !open ? <p className="mt-1 text-xs text-warning">{message}</p> : null}
      <Modal
        open={open}
        onClose={() => {
          if (!sending) setOpen(false);
        }}
        titleId="report-title"
        className="w-full max-w-md rounded-xl border border-border-default bg-surface p-5 shadow-elevated"
      >
        <h2 id="report-title" className="text-base font-semibold text-fg">
          문항 신고
        </h2>
        <label className="mt-3 block text-xs text-fg-muted" htmlFor="report-reason">
          사유
        </label>
        <select
          id="report-reason"
          value={reason}
          onChange={(event) => setReason(event.target.value as QuestionReportReason)}
          className="mt-1 w-full rounded-lg border border-border-strong bg-canvas px-3 py-2 text-sm"
        >
          {REASONS.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
        <label className="mt-3 block text-xs text-fg-muted" htmlFor="report-body">
          내용 (300자 이내)
        </label>
        <textarea
          id="report-body"
          maxLength={300}
          value={body}
          onChange={(event) => setBody(event.target.value.slice(0, 300))}
          rows={4}
          className="mt-1 w-full rounded-lg border border-border-strong bg-canvas px-3 py-2 text-sm"
        />
        <p className="mt-1 text-right text-xs text-fg-subtle">{body.length}/300</p>
        {message ? <p className="mt-2 text-sm text-warning">{message}</p> : null}
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg border border-border-strong px-3 py-1.5 text-sm"
          >
            닫기
          </button>
          <button
            type="button"
            disabled={sending || body.trim().length === 0}
            onClick={() => void submit()}
            className="rounded-lg bg-primary px-3 py-1.5 text-sm text-primary-fg disabled:opacity-60"
          >
            {sending ? "보내는 중" : "보내기"}
          </button>
        </div>
      </Modal>
    </div>
  );
}
