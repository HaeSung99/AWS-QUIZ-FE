"use client";

import { adminApi, getApiErrorMessage, isApiConfigured, type Notice } from "@/lib/api";
import { formatDateTimeSeoul } from "@/lib/date-kst";
import type { FormEvent } from "react";
import { useEffect, useState } from "react";

export default function AdminNoticePage() {
  const [noticeTitle, setNoticeTitle] = useState("");
  const [noticeBody, setNoticeBody] = useState("");
  const [noticePinned, setNoticePinned] = useState(false);
  const [noticeMessage, setNoticeMessage] = useState("");
  const [notices, setNotices] = useState<Notice[]>([]);
  const [editingNoticeId, setEditingNoticeId] = useState("");

  const loadNotices = async () => {
    try {
      setNotices(await adminApi.getNotices());
    } catch {
      setNotices([]);
    }
  };

  useEffect(() => {
    if (!isApiConfigured()) return;
    let cancelled = false;
    void (async () => {
      try {
        const data = await adminApi.getNotices();
        if (!cancelled) setNotices(data);
      } catch {
        if (!cancelled) setNotices([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const onCreateNotice = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setNoticeMessage("");
    const editingId = editingNoticeId;
    const body = { title: noticeTitle, body: noticeBody, pinned: noticePinned };
    try {
      if (editingId) {
        await adminApi.updateNotice(editingId, body);
      } else {
        await adminApi.createNotice(body);
      }
      setNoticeTitle("");
      setNoticeBody("");
      setNoticePinned(false);
      setEditingNoticeId("");
      setNoticeMessage(editingId ? "공지 수정 완료" : "공지 저장 완료");
      await loadNotices();
    } catch (err) {
      setNoticeMessage(getApiErrorMessage(err, "공지 저장 실패"));
    }
  };

  const onDeleteNotice = async (noticeId: string) => {
    setNoticeMessage("");
    try {
      await adminApi.deleteNotice(noticeId);
      if (editingNoticeId === noticeId) {
        setEditingNoticeId("");
        setNoticeTitle("");
        setNoticeBody("");
        setNoticePinned(false);
      }
      await loadNotices();
      setNoticeMessage("공지 삭제 완료");
    } catch (err) {
      setNoticeMessage(getApiErrorMessage(err, "공지 삭제 실패"));
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl rounded-lg border border-border-default bg-surface p-4 shadow-card md:p-6">
      <h2 className="text-lg font-semibold text-fg">{editingNoticeId ? "공지 수정" : "공지 작성"}</h2>
      <form onSubmit={onCreateNotice} className="mt-4 flex flex-col gap-3">
        <input
          type="text"
          value={noticeTitle}
          onChange={(e) => setNoticeTitle(e.target.value)}
          placeholder="공지 제목"
          className="rounded-lg border border-border-default bg-surface-2 px-3 py-2 text-sm text-fg placeholder:text-fg-subtle focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          required
        />
        <textarea
          value={noticeBody}
          onChange={(e) => setNoticeBody(e.target.value)}
          placeholder="공지 내용"
          className="min-h-28 rounded-lg border border-border-default bg-surface-2 px-3 py-2 text-sm text-fg placeholder:text-fg-subtle focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          required
        />
        <label className="flex items-center gap-2 text-sm text-fg-muted">
          <input
            type="checkbox"
            checked={noticePinned}
            onChange={(e) => setNoticePinned(e.target.checked)}
            className="accent-primary"
          />
          상단 고정
        </label>
        {noticeMessage ? <p className="text-sm text-warning">{noticeMessage}</p> : null}
        <div className="flex gap-2">
          <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-fg hover:bg-primary-hover">
            {editingNoticeId ? "공지 수정 저장" : "공지 저장"}
          </button>
          {editingNoticeId ? (
            <button
              type="button"
              onClick={() => {
                setEditingNoticeId("");
                setNoticeTitle("");
                setNoticeBody("");
                setNoticePinned(false);
              }}
              className="rounded-lg border border-border-strong px-4 py-2 text-sm text-fg hover:bg-surface-hover"
            >
              수정 취소
            </button>
          ) : null}
        </div>
      </form>

      <div className="mt-5 space-y-2">
        {notices.map((notice) => (
          <div key={notice.id} className="rounded-lg border border-border-default bg-surface-2 px-3 py-3 text-sm">
            <p className="font-medium text-fg">
              {notice.pinned ? <span className="mr-1 text-warning">[고정]</span> : null}
              {notice.title}
            </p>
            <p className="mt-1 whitespace-pre-line break-words text-fg-muted">{notice.body}</p>
            <p className="mt-1 text-xs text-fg-subtle">작성일: {formatDateTimeSeoul(notice.createdAt)}</p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingNoticeId(notice.id);
                  setNoticeTitle(notice.title);
                  setNoticeBody(notice.body);
                  setNoticePinned(notice.pinned ?? false);
                }}
                className="rounded-md border border-border-strong px-2 py-1 text-xs text-fg hover:bg-surface-hover"
              >
                수정
              </button>
              <button
                type="button"
                onClick={() => void onDeleteNotice(notice.id)}
                className="rounded-md bg-danger/20 px-2 py-1 text-xs text-danger hover:bg-danger/30"
              >
                삭제
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
