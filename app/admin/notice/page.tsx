"use client";

import { adminApi, getApiErrorMessage, isApiConfigured } from "@/lib/api";
import Link from "next/link";
import { formatDateTimeSeoul } from "@/lib/date-kst";
import type { Notice } from "@/lib/api";
import type { FormEvent } from "react";
import { useEffect, useState, useSyncExternalStore } from "react";

type AuthUser = { id: number; email: string; name: string; role: "user" | "admin" };

const ACCESS_TOKEN_KEY = process.env.NEXT_PUBLIC_AUTH_TOKEN_KEY;
const AUTH_USER_KEY = process.env.NEXT_PUBLIC_AUTH_USER_KEY;
const subscribeNoop = () => () => {};

export default function AdminNoticePage() {
  const isHydrated = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const [noticeTitle, setNoticeTitle] = useState("");
  const [noticeBody, setNoticeBody] = useState("");
  const [noticePinned, setNoticePinned] = useState(false);
  const [noticeMessage, setNoticeMessage] = useState("");
  const [notices, setNotices] = useState<Notice[]>([]);
  const [editingNoticeId, setEditingNoticeId] = useState("");

  const auth = (() => {
    if (!isHydrated || !ACCESS_TOKEN_KEY || !AUTH_USER_KEY) {
      return { token: null as string | null, user: null as AuthUser | null };
    }
    const token = localStorage.getItem(ACCESS_TOKEN_KEY);
    const raw = localStorage.getItem(AUTH_USER_KEY);
    if (!token || !raw) return { token: null, user: null };
    try {
      return { token, user: JSON.parse(raw) as AuthUser };
    } catch {
      return { token: null, user: null };
    }
  })();

  const token = auth.token;

  const loadNotices = async () => {
    if (!token) return;
    try {
      setNotices(await adminApi.getNotices());
    } catch {
      setNotices([]);
    }
  };

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    void (async () => {
      try {
        const data = await adminApi.getNotices();
        if (!cancelled) setNotices(data);
      } catch {
        if (!cancelled) setNotices([]);
      }
    })();
    return () => { cancelled = true; };
  }, [token]);

  const onCreateNotice = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!token) return;
    setNoticeMessage("");
    const body = { title: noticeTitle, body: noticeBody, pinned: noticePinned };
    try {
      if (editingNoticeId) {
        await adminApi.updateNotice(editingNoticeId, body);
      } else {
        await adminApi.createNotice(body);
      }
      setNoticeTitle("");
      setNoticeBody("");
      setNoticePinned(false);
      setEditingNoticeId("");
      setNoticeMessage(editingNoticeId ? "공지 수정 완료" : "공지 저장 완료");
      await loadNotices();
    } catch (err) {
      setNoticeMessage(getApiErrorMessage(err, "공지 저장 실패"));
    }
  };

  const onDeleteNotice = async (noticeId: string) => {
    if (!token) return;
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

  if (!isHydrated) {
    return <main className="flex flex-1 items-center justify-center bg-canvas text-fg-muted">확인 중...</main>;
  }

  if (!isApiConfigured() || !ACCESS_TOKEN_KEY || !AUTH_USER_KEY) {
    return (
      <main className="flex flex-1 items-center justify-center bg-canvas text-fg-muted">
        환경변수 설정을 확인해주세요.
      </main>
    );
  }

  if (!auth.token || !auth.user || auth.user.role !== "admin") {
    return (
      <main className="flex flex-1 items-center justify-center bg-canvas px-4">
        <div className="w-full max-w-md rounded-lg border border-border-default bg-surface p-6 text-center shadow-card">
          <h1 className="text-lg font-semibold text-fg">Admin 접근 제한</h1>
          <p className="mt-2 text-sm text-fg-muted">관리자 계정으로 로그인해야 합니다.</p>
          <div className="mt-4 flex items-center justify-center gap-3">
            <Link href="/login" className="rounded-md border border-border-strong px-3 py-1.5 text-sm text-fg hover:bg-surface-hover">
              로그인
            </Link>
            <Link href="/" className="text-sm text-primary-text hover:underline">
              메인으로
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex flex-1 flex-col bg-canvas text-fg md:flex-row">
      <aside className="hidden w-60 shrink-0 border-r border-border-default bg-surface p-4 md:block">
        <h1 className="text-base font-semibold text-fg">Admin Dashboard</h1>
        <div className="mt-5 flex flex-col gap-2">
          <Link href="/admin" className="rounded-lg border border-border-default px-3 py-2 text-sm text-fg hover:bg-surface-hover">
            통계
          </Link>
          <Link href="/admin/notice" className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-fg">
            공지
          </Link>
          <Link href="/admin/workbook" className="rounded-lg border border-border-default px-3 py-2 text-sm text-fg hover:bg-surface-hover">
            문제집
          </Link>
        </div>
      </aside>

      <nav className="flex border-b border-border-default bg-surface md:hidden">
        <Link href="/admin" className="flex-1 px-4 py-3 text-center text-sm text-fg-muted hover:bg-surface-hover">
          통계
        </Link>
        <Link href="/admin/notice" className="flex-1 border-b-2 border-primary bg-primary/10 px-4 py-3 text-center text-sm font-medium text-primary-text">
          공지
        </Link>
        <Link href="/admin/workbook" className="flex-1 px-4 py-3 text-center text-sm text-fg-muted hover:bg-surface-hover">
          문제집
        </Link>
      </nav>

      <section className="flex-1 p-4 md:p-6">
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
                <p className="mt-1 whitespace-pre-line break-words text-fg-muted">
                  {notice.body}
                </p>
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
      </section>
    </main>
  );
}
