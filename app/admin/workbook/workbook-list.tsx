"use client";

import { formatDateTimeSeoul } from "@/lib/date-kst";
import type { Workbook, WorkbookAccuracy } from "@/lib/api";

export type WorkbookConfirmRequest = {
  type: "publishWorkbook" | "unpublishWorkbook" | "deleteWorkbook";
  workbookId: string;
  message: string;
};

export function WorkbookList({
  workbooks,
  accuracyById,
  selectedId,
  search,
  menuId,
  onSearch,
  onToggleMenu,
  onSelect,
  onEdit,
  onAskConfirm,
}: {
  workbooks: Workbook[];
  accuracyById: Map<string, WorkbookAccuracy>;
  selectedId: string;
  search: string;
  menuId: string;
  onSearch: (value: string) => void;
  onToggleMenu: (workbookId: string) => void;
  onSelect: (workbookId: string) => void;
  onEdit: (workbook: Workbook) => void;
  onAskConfirm: (request: WorkbookConfirmRequest) => void;
}) {
  return (
    <section className="rounded-lg border border-border-default bg-surface p-4 shadow-card">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-fg">문제집 목록</h2>
        <label className="flex items-center gap-1 text-xs font-medium text-fg">
          검색
          <input
            type="search"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="제목"
            className="w-28 rounded-lg border border-border-default bg-surface-2 px-2 py-1 text-fg placeholder:text-fg-subtle focus:border-primary focus:outline-none"
          />
        </label>
      </div>
      <div className="mt-3 max-h-[560px] space-y-2 overflow-y-auto pr-1">
        {workbooks.map((workbook) => {
          const accuracy = accuracyById.get(workbook.id);
          const selected = selectedId === workbook.id;
          return (
            <article
              key={workbook.id}
              className={`rounded-lg border p-3 ${
                selected ? "border-primary bg-primary/10" : "border-border-default bg-surface-2"
              }`}
            >
              <p className="text-xs text-fg-subtle">{workbook.certificationType}</p>
              <p className="mt-1 text-sm font-medium leading-snug text-fg">{workbook.title}</p>
              <p className="mt-1 text-xs font-medium">
                <span className={workbook.status === "draft" ? "text-warning" : "text-success"}>
                  {workbook.status === "draft" ? "게시전" : "게시완료"}
                </span>
              </p>
              <p className="mt-1 line-clamp-2 text-xs text-fg-muted">{workbook.summary}</p>
              <p className="mt-1 text-xs text-fg-subtle">
                작성일 {formatDateTimeSeoul(workbook.createdAt)} / 수정일{" "}
                {formatDateTimeSeoul(workbook.updatedAt)}
              </p>
              <p className="mt-2 text-xs text-primary-text">
                정답률 {accuracy ? `${accuracy.accuracy.toFixed(1)}%` : "-"}
                {accuracy ? ` (참여 ${accuracy.attemptCount}명)` : ""}
              </p>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${Math.max(0, Math.min(100, accuracy?.accuracy ?? 0))}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelect(workbook.id)}
                  className="cursor-pointer rounded border border-border-strong px-2 py-1 text-xs text-fg hover:bg-surface-hover"
                >
                  문제집 선택
                </button>
                <button
                  type="button"
                  aria-expanded={menuId === workbook.id}
                  onClick={() => onToggleMenu(workbook.id)}
                  className="cursor-pointer rounded border border-border-strong px-2 py-1 text-xs text-fg hover:bg-surface-hover"
                >
                  메뉴
                </button>
              </div>
              {menuId === workbook.id ? (
                <div className="mt-2 flex flex-col gap-1 rounded-lg border border-border-default bg-surface p-2">
                  <button
                    type="button"
                    onClick={() => onEdit(workbook)}
                    className="cursor-pointer rounded px-2 py-1 text-left text-xs text-fg hover:bg-surface-hover"
                  >
                    문제집 정보 수정
                  </button>
                  {workbook.status === "draft" ? (
                    <button
                      type="button"
                      onClick={() =>
                        onAskConfirm({
                          type: "publishWorkbook",
                          workbookId: workbook.id,
                          message: `「${workbook.title}」을(를) 게시하면 이용자 홈에 노출됩니다. (문항 수가 목표에 도달한 경우에만 목록에 표시됩니다) 진행할까요?`,
                        })
                      }
                      className="cursor-pointer rounded px-2 py-1 text-left text-xs text-success hover:bg-success/10"
                    >
                      게시
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        onAskConfirm({
                          type: "unpublishWorkbook",
                          workbookId: workbook.id,
                          message: `「${workbook.title}」게시를 취소하면 이용자에게 더 이상 보이지 않습니다. 진행할까요?`,
                        })
                      }
                      className="cursor-pointer rounded px-2 py-1 text-left text-xs text-warning hover:bg-warning/10"
                    >
                      게시 취소
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      onAskConfirm({
                        type: "deleteWorkbook",
                        workbookId: workbook.id,
                        message: `문제집 "${workbook.title}"을(를) 정말 삭제하시겠습니까? 관련 문항도 함께 삭제될 수 있습니다.`,
                      })
                    }
                    className="cursor-pointer rounded px-2 py-1 text-left text-xs text-danger hover:bg-danger/10"
                  >
                    삭제
                  </button>
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}
