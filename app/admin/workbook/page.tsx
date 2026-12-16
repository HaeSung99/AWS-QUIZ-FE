"use client";

import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { showToast } from "@/components/toast";
import { saveFeedback } from "@/lib/save-feedback";
import {
  adminApi,
  getApiErrorMessage,
  isApiConfigured,
  type Workbook,
  type WorkbookAccuracy,
} from "@/lib/api";
import type { FormEvent } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { QuestionForm } from "./question-form";
import { WorkbookList, type WorkbookConfirmRequest } from "./workbook-list";

type WorkbookConfirm = WorkbookConfirmRequest | { type: "saveWorkbookEdit"; message: string };

const wbLatestTime = (wb: Workbook) => {
  const updated = wb.updatedAt ? new Date(wb.updatedAt).getTime() : NaN;
  const created = wb.createdAt ? new Date(wb.createdAt).getTime() : NaN;
  if (!Number.isNaN(updated)) return updated;
  if (!Number.isNaN(created)) return created;
  return 0;
};

export default function AdminWorkbookPage() {
  const [workbooks, setWorkbooks] = useState<Workbook[]>([]);
  const [accuracyRows, setAccuracyRows] = useState<WorkbookAccuracy[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedWorkbookId, setSelectedWorkbookId] = useState("");
  const [searchKeyword, setSearchKeyword] = useState("");
  const [menuWorkbookId, setMenuWorkbookId] = useState("");
  const [certificationType, setCertificationType] = useState("");
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [questionCount, setQuestionCount] = useState(20);
  const [editingWorkbookId, setEditingWorkbookId] = useState("");
  const [saving, setSaving] = useState(false);
  const [reindexing, setReindexing] = useState(false);
  const [confirm, setConfirm] = useState<WorkbookConfirm | null>(null);
  const [focusItemId, setFocusItemId] = useState("");

  const loadData = useCallback(async () => {
    if (!isApiConfigured()) return;
    try {
      const [nextWorkbooks, nextAccuracy, nextCategories] = await Promise.all([
        adminApi.getWorkbooks(),
        adminApi.getWorkbookAccuracy(),
        adminApi.getQuestionCategories(),
      ]);
      setWorkbooks(Array.isArray(nextWorkbooks) ? nextWorkbooks : []);
      setAccuracyRows(Array.isArray(nextAccuracy) ? nextAccuracy : []);
      setCategories(Array.isArray(nextCategories) ? nextCategories : []);
    } catch (err) {
      showToast(getApiErrorMessage(err, "문제집 정보를 불러오지 못했습니다."), "error");
      setWorkbooks([]);
      setAccuracyRows([]);
      setCategories([]);
    }
  }, []);

  useEffect(() => {
    void loadData();
    const params = new URLSearchParams(window.location.search);
    const workbookId = params.get("workbookId");
    const itemId = params.get("itemId");
    if (workbookId) setSelectedWorkbookId(workbookId);
    if (itemId) setFocusItemId(itemId);
  }, [loadData]);

  const resetWorkbookForm = () => {
    setCertificationType("");
    setTitle("");
    setSummary("");
    setQuestionCount(20);
    setEditingWorkbookId("");
  };

  const saveWorkbook = async () => {
    if (!isApiConfigured()) return;
    setSaving(true);
    try {
      if (editingWorkbookId) {
        const saved = await adminApi.updateWorkbook(editingWorkbookId, {
          certificationType,
          title,
          summary,
          questionCount,
        });
        const feedback = saveFeedback(saved.embeddingPending, "문제집 수정 완료");
        showToast(feedback.message, feedback.tone);
      } else {
        await adminApi.createWorkbook({
          certificationType,
          title,
          summary,
          questionCount,
        });
        showToast("문제집 생성 완료", "success");
      }
      resetWorkbookForm();
      await loadData();
    } catch (err) {
      showToast(getApiErrorMessage(err, "문제집 생성 실패"), "error");
    } finally {
      setSaving(false);
    }
  };

  const onCreateWorkbook = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (editingWorkbookId) {
      setConfirm({ type: "saveWorkbookEdit", message: "문제집 수정 내용을 저장하시겠습니까?" });
      return;
    }
    await saveWorkbook();
  };

  const setWorkbookStatus = async (workbookId: string, status: "draft" | "published") => {
    try {
      const saved = await adminApi.updateWorkbook(workbookId, { status });
      const success =
        status === "published" ? "게시되었습니다." : "게시가 취소되었습니다. (이용자 목록에서 숨깁니다)";
      const feedback = saveFeedback(saved.embeddingPending, success);
      showToast(feedback.message, feedback.tone);
      await loadData();
    } catch (err) {
      showToast(getApiErrorMessage(err, "상태를 변경하지 못했습니다."), "error");
    }
  };

  const deleteWorkbook = async (workbookId: string) => {
    try {
      await adminApi.deleteWorkbook(workbookId);
      if (selectedWorkbookId === workbookId) setSelectedWorkbookId("");
      if (editingWorkbookId === workbookId) resetWorkbookForm();
      showToast("문제집 삭제 완료", "success");
      await loadData();
    } catch (err) {
      showToast(getApiErrorMessage(err, "문제집 삭제 실패"), "error");
    }
  };

  const onConfirm = async () => {
    const current = confirm;
    setConfirm(null);
    if (!current) return;
    if (current.type === "saveWorkbookEdit") {
      await saveWorkbook();
      return;
    }
    if (current.type === "publishWorkbook") await setWorkbookStatus(current.workbookId, "published");
    if (current.type === "unpublishWorkbook") await setWorkbookStatus(current.workbookId, "draft");
    if (current.type === "deleteWorkbook") await deleteWorkbook(current.workbookId);
  };

  const accuracyById = useMemo(() => {
    const map = new Map<string, WorkbookAccuracy>();
    for (const row of accuracyRows) map.set(row.workbookId, row);
    return map;
  }, [accuracyRows]);

  const filteredWorkbooks = useMemo(() => {
    const q = searchKeyword.trim().toLowerCase();
    const list = !q
      ? workbooks
      : workbooks.filter(
          (wb) =>
            wb.title.toLowerCase().includes(q) ||
            wb.certificationType.toLowerCase().includes(q) ||
            wb.summary.toLowerCase().includes(q),
        );
    return [...list].sort((a, b) => wbLatestTime(b) - wbLatestTime(a));
  }, [workbooks, searchKeyword]);

  const selectedWorkbook = workbooks.find((wb) => wb.id === selectedWorkbookId) ?? null;
  const totalAttempts = accuracyRows.reduce((acc, row) => acc + row.attemptCount, 0);
  const avgAccuracy =
    accuracyRows.length === 0
      ? 0
      : Number((accuracyRows.reduce((acc, row) => acc + row.accuracy, 0) / accuracyRows.length).toFixed(1));

  return (
    <div>
      <div className="grid gap-4 md:grid-cols-3">
        <article className="rounded-lg border border-border-default bg-surface p-4 shadow-card">
          <p className="text-xs text-fg-subtle">문제집 수</p>
          <p className="mt-1 text-2xl font-semibold text-fg">{workbooks.length}</p>
        </article>
        <article className="rounded-lg border border-border-default bg-surface p-4 shadow-card">
          <p className="text-xs text-fg-subtle">총 풀이 시도</p>
          <p className="mt-1 text-2xl font-semibold text-fg">{totalAttempts}</p>
        </article>
        <article className="rounded-lg border border-border-default bg-surface p-4 shadow-card">
          <p className="text-xs text-fg-subtle">문제집 평균 정답률</p>
          <p className="mt-1 text-2xl font-semibold text-fg">{avgAccuracy}%</p>
        </article>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.1fr_1.9fr]">
        <WorkbookList
          workbooks={filteredWorkbooks}
          accuracyById={accuracyById}
          selectedId={selectedWorkbookId}
          search={searchKeyword}
          menuId={menuWorkbookId}
          onSearch={setSearchKeyword}
          onToggleMenu={(workbookId) =>
            setMenuWorkbookId((current) => (current === workbookId ? "" : workbookId))
          }
          onSelect={(workbookId) => {
            setSelectedWorkbookId(workbookId);
            setMenuWorkbookId("");
          }}
          onEdit={(workbook) => {
            setEditingWorkbookId(workbook.id);
            setCertificationType(workbook.certificationType);
            setTitle(workbook.title);
            setSummary(workbook.summary);
            setQuestionCount(workbook.questionCount);
            setMenuWorkbookId("");
          }}
          onAskConfirm={(request) => {
            setMenuWorkbookId("");
            setConfirm(request);
          }}
        />

        <div className="space-y-4">
          <section className="rounded-lg border border-border-default bg-surface p-4 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-fg">
              {editingWorkbookId ? "문제집 수정" : "문제집 생성"}
            </h3>
            <button
              type="button"
              disabled={reindexing}
              onClick={() => {
                setReindexing(true);
                void adminApi
                  .reindexEmbeddings()
                  .then((result) => {
                    const pending = result.embeddingPending > 0 ? " 일부는 아직 색인되지 않았습니다." : "";
                    showToast(`색인 ${result.indexed}/${result.attempted}건 완료.${pending}`, "success");
                  })
                  .catch((error) => showToast(getApiErrorMessage(error, "임베딩 재색인에 실패했습니다."), "error"))
                  .finally(() => setReindexing(false));
              }}
              className="rounded-lg border border-border-strong px-3 py-1.5 text-xs text-fg hover:bg-surface-hover disabled:opacity-60"
            >
              {reindexing ? "재색인 중" : "임베딩 재색인"}
            </button>
            </div>
            <p className="mt-1 text-xs text-primary-text">
              {editingWorkbookId ? "문제집 정보 수정 모드" : "새 문제집 생성 모드"}
            </p>
            <form onSubmit={onCreateWorkbook} className="mt-3 grid gap-2 md:grid-cols-2">
              <label className="flex flex-col gap-1 text-xs font-medium text-fg">
                자격증 종류
                <input
                  type="text"
                  value={certificationType}
                  onChange={(e) => setCertificationType(e.target.value)}
                  placeholder="예: SAA-C03"
                  className="rounded-lg border border-border-default bg-surface-2 px-3 py-2 text-sm text-fg placeholder:text-fg-subtle focus:border-primary focus:outline-none"
                  required
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-medium text-fg">
                문항 수
                <input
                  type="number"
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  min={1}
                  className="rounded-lg border border-border-default bg-surface-2 px-3 py-2 text-sm text-fg placeholder:text-fg-subtle focus:border-primary focus:outline-none"
                  required
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-medium text-fg md:col-span-2">
                문제집 제목
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="rounded-lg border border-border-default bg-surface-2 px-3 py-2 text-sm text-fg placeholder:text-fg-subtle focus:border-primary focus:outline-none"
                  required
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-medium text-fg md:col-span-2">
                간단 설명
                <textarea
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="min-h-20 rounded-lg border border-border-default bg-surface-2 px-3 py-2 text-sm text-fg placeholder:text-fg-subtle focus:border-primary focus:outline-none"
                  required
                />
              </label>
              <button
                type="submit"
                disabled={saving}
                className="cursor-pointer rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-fg hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? "저장 중..." : editingWorkbookId ? "문제집 수정 저장" : "문제집 생성"}
              </button>
              {editingWorkbookId ? (
                <button
                  type="button"
                  onClick={resetWorkbookForm}
                  className="cursor-pointer rounded-lg border border-border-strong px-3 py-2 text-sm text-fg hover:bg-surface-hover"
                >
                  수정 취소
                </button>
              ) : null}
            </form>
          </section>

          <QuestionForm
            workbook={selectedWorkbook}
            categories={categories}
            onChanged={loadData}
            focusItemId={focusItemId}
            onClear={() => setSelectedWorkbookId("")}
          />
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(confirm)}
        message={confirm?.message ?? ""}
        onCancel={() => setConfirm(null)}
        onConfirm={() => void onConfirm()}
      />
    </div>
  );
}
