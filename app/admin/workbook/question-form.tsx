"use client";

import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { showToast } from "@/components/toast";
import { saveFeedback } from "@/lib/save-feedback";
import {
  adminApi,
  getApiErrorMessage,
  isApiConfigured,
  type AdminQuestionItem,
  type CategoryRecommendation,
  type Workbook,
} from "@/lib/api";
import type { FormEvent } from "react";
import { useEffect, useMemo, useRef, useState } from "react";

type QuestionItem = AdminQuestionItem & { questionId?: string };
type CategoryRecommendationResponse = CategoryRecommendation & {
  maxSimilarity?: number;
  averageSimilarity?: number;
  similarQuestionCount?: number;
  reason?: string;
};
type ItemConfirm = {
  type: "deleteItem" | "saveItemEdit";
  message: string;
  itemId?: string;
};

const emptyChoices = ["", "", "", ""];

export function QuestionForm({
  workbook,
  categories,
  onChanged,
  onClear,
  focusItemId = "",
}: {
  workbook: Workbook | null;
  categories: string[];
  onChanged: () => Promise<void>;
  onClear?: () => void;
  focusItemId?: string;
}) {
  const [items, setItems] = useState<QuestionItem[]>([]);
  const [questionNumber, setQuestionNumber] = useState(1);
  const [questionDescription, setQuestionDescription] = useState("");
  const [choiceCount, setChoiceCount] = useState(4);
  const [choiceValues, setChoiceValues] = useState<string[]>(emptyChoices);
  const [answerIndexes, setAnswerIndexes] = useState<number[]>([]);
  const [accuracyFilter, setAccuracyFilter] = useState<"" | "low" | "high">("");
  const [hint, setHint] = useState("");
  const [explanation, setExplanation] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [questionCategory, setQuestionCategory] = useState("");
  const [editingItemId, setEditingItemId] = useState("");
  const [recommendingCategory, setRecommendingCategory] = useState(false);
  const [categoryRecommendations, setCategoryRecommendations] = useState<
    CategoryRecommendationResponse[]
  >([]);
  const [savingItem, setSavingItem] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState<ItemConfirm | null>(null);
  const [draftReadyId, setDraftReadyId] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const workbookId = workbook?.id ?? "";

  const resetItemForm = (keepMetadata = false) => {
    setQuestionNumber(1);
    setQuestionDescription("");
    setChoiceCount(4);
    setChoiceValues([...emptyChoices]);
    setAnswerIndexes([]);
    setHint("");
    setExplanation("");
    if (!keepMetadata) {
      setDifficulty("");
      setQuestionCategory("");
    }
    setEditingItemId("");
    setCategoryRecommendations([]);
    setFieldErrors({});
  };

  const applyNextNumber = (list: QuestionItem[], cap: number) => {
    const lastNumber = list.length > 0 ? Math.max(...list.map((item) => item.questionNumber)) : 0;
    if (cap > 0 && list.length >= cap) setQuestionNumber(cap);
    else setQuestionNumber(lastNumber + 1);
  };

  const loadItems = async (id: string, accuracy: "" | "low" | "high" = accuracyFilter) => {
    if (!isApiConfigured()) return;
    try {
      const data = await adminApi.getWorkbookItems(id, {
        accuracy: accuracy || undefined,
        minAttempts: accuracy ? 5 : undefined,
      });
      const list = (Array.isArray(data) ? data : []).sort(
        (a, b) => a.questionNumber - b.questionNumber,
      );
      setItems(list);
      applyNextNumber(list, workbook?.questionCount ?? 0);
    } catch {
      setItems([]);
      setQuestionNumber(1);
    }
  };

  useEffect(() => {
    setQuestionNumber(1);
    setQuestionDescription("");
    setChoiceCount(4);
    setChoiceValues([...emptyChoices]);
    setAnswerIndexes([]);
    setHint("");
    setExplanation("");
    setDifficulty("");
    setQuestionCategory("");
    setEditingItemId("");
    setCategoryRecommendations([]);
    setFieldErrors({});
    if (!workbookId) {
      setItems([]);
      setDraftReadyId("");
      return;
    }
    try {
      const raw = localStorage.getItem(`aws-quiz-item-draft:${workbookId}`);
      if (raw) {
        const draft = JSON.parse(raw) as {
          questionDescription?: string;
          choiceValues?: string[];
          choiceCount?: number;
          answerIndexes?: number[];
          answerNumber?: string;
          hint?: string;
          explanation?: string;
          difficulty?: string;
          questionCategory?: string;
        };
        if (draft.questionDescription) setQuestionDescription(draft.questionDescription);
        if (Array.isArray(draft.choiceValues) && draft.choiceValues.length >= 2) {
          setChoiceValues(draft.choiceValues);
          setChoiceCount(draft.choiceCount ?? draft.choiceValues.length);
        }
        if (Array.isArray(draft.answerIndexes)) setAnswerIndexes(draft.answerIndexes);
        else if (draft.answerNumber) setAnswerIndexes([Number(draft.answerNumber) - 1]);
        if (draft.hint) setHint(draft.hint);
        if (draft.explanation) setExplanation(draft.explanation);
        if (draft.difficulty) setDifficulty(draft.difficulty);
        if (draft.questionCategory) setQuestionCategory(draft.questionCategory);
      }
    } catch {
      /* 손상된 초안은 무시 */
    }
    setDraftReadyId(workbookId);
    void loadItems(workbookId);
    // 문제집 전환 시에만 폼과 초안을 맞춥니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workbookId]);

  useEffect(() => {
    if (!focusItemId) return;
    const item = items.find((row) => row.id === focusItemId);
    if (!item) return;
    setEditingItemId(item.id);
    setQuestionNumber(item.questionNumber);
    setQuestionDescription(item.questionDescription);
    setChoiceCount(Math.max(2, item.choices.length));
    setChoiceValues(item.choices);
    const answers = Array.isArray(item.answer) ? item.answer : [item.answer];
    setAnswerIndexes(
      answers
        .map((answer) => item.choices.findIndex((choice) => choice === answer))
        .filter((index) => index >= 0),
    );
    setHint(item.hint ?? "");
    setExplanation(item.explanation ?? "");
    setDifficulty(item.difficulty);
    setQuestionCategory(item.questionCategory);
  }, [focusItemId, items]);

  useEffect(() => {
    if (!workbookId || editingItemId || draftReadyId !== workbookId) return;
    const hasContent =
      questionDescription.trim().length > 0 ||
      choiceValues.some((choice) => choice.trim()) ||
      hint.trim().length > 0;
    if (!hasContent) return;
    const handle = window.setTimeout(() => {
      localStorage.setItem(
        `aws-quiz-item-draft:${workbookId}`,
        JSON.stringify({
          questionDescription,
          choiceValues,
          choiceCount,
          answerIndexes,
          hint,
          explanation,
          difficulty,
          questionCategory,
        }),
      );
    }, 500);
    return () => window.clearTimeout(handle);
  }, [
    workbookId,
    editingItemId,
    draftReadyId,
    questionDescription,
    choiceValues,
    choiceCount,
    answerIndexes,
    hint,
    explanation,
    difficulty,
    questionCategory,
  ]);

  useEffect(() => {
    setFieldErrors((prev) => {
      if (Object.keys(prev).length === 0) return prev;
      const next = { ...prev };
      const choices = choiceValues.slice(0, choiceCount).map((choice) => choice.trim());
      const validAnswers = answerIndexes.filter((index) => index >= 0 && index < choices.length && choices[index]);
      if (next.description && questionDescription.trim()) delete next.description;
      if (next.choices && choices.every((choice) => choice)) delete next.choices;
      if (next.answer && validAnswers.length > 0) {
        delete next.answer;
      }
      if (next.difficulty && difficulty) delete next.difficulty;
      if (next.category && questionCategory.trim()) delete next.category;
      return Object.keys(next).length === Object.keys(prev).length ? prev : next;
    });
  }, [questionDescription, choiceValues, choiceCount, answerIndexes, difficulty, questionCategory]);

  useEffect(() => {
    if (!workbookId) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement;
      if ((e.metaKey || e.ctrlKey) && (e.key === "Enter" || e.key.toLowerCase() === "s")) {
        e.preventDefault();
        const form = document.getElementById("quiz-item-form");
        if (form instanceof HTMLFormElement) form.requestSubmit();
        return;
      }
      if (typing) return;
      const num = Number(e.key);
      if (Number.isInteger(num) && num >= 1 && num <= choiceCount) {
        setAnswerIndexes((prev) =>
          prev.includes(num - 1) ? prev.filter((index) => index !== num - 1) : [...prev, num - 1],
        );
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [workbookId, choiceCount]);

  const atNewItemLimit = useMemo(() => {
    if (!workbook || editingItemId) return false;
    return items.length >= workbook.questionCount;
  }, [workbook, items.length, editingItemId]);

  const itemFormMode = !workbook
    ? "문제집 선택 필요"
    : editingItemId
      ? "문제 수정 모드"
      : "새 문제 생성 모드";

  const addChoice = () => {
    if (choiceCount >= 8) return;
    setChoiceCount((c) => c + 1);
    setChoiceValues((prev) => [...prev, ""]);
  };

  const removeChoice = (idx: number) => {
    if (choiceCount <= 2) return;
    setChoiceCount((c) => c - 1);
    setChoiceValues((prev) => prev.filter((_, i) => i !== idx));
    setAnswerIndexes((prev) =>
      prev
        .filter((index) => index !== idx)
        .map((index) => (index > idx ? index - 1 : index)),
    );
  };

  const autoGrow = (el: HTMLTextAreaElement) => {
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  };

  const saveItem = async () => {
    if (!isApiConfigured() || !workbook) return;
    if (!editingItemId && items.length >= workbook.questionCount) {
      showToast(
        "목표 문항 수를 모두 채웠습니다. 새 문항을 추가하려면 목표 문항 수를 늘리거나 기존 문항을 삭제하세요.",
        "error",
      );
      return;
    }
    const choices = choiceValues.slice(0, choiceCount).map((choice) => choice.trim());
    const picked = [...answerIndexes]
      .filter((index) => index >= 0 && index < choices.length && choices[index])
      .sort((a, b) => a - b);
    const trimmedQuestionCategory = questionCategory.trim();
    const nextErrors: Record<string, string> = {};
    if (!questionDescription.trim()) nextErrors.description = "문제 설명을 입력해주세요.";
    if (choices.some((choice) => !choice)) nextErrors.choices = "비어 있는 보기가 있습니다.";
    if (picked.length === 0) {
      nextErrors.answer = "정답 보기를 하나 이상 선택해주세요.";
    }
    if (!difficulty) nextErrors.difficulty = "난이도를 선택해주세요.";
    if (!trimmedQuestionCategory) nextErrors.category = "문제 종류를 선택해주세요.";
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      showToast(Object.values(nextErrors)[0], "warning");
      return;
    }

    setSavingItem(true);
    try {
      const payload = {
        questionDescription,
        choices,
        answer: picked.length === 1 ? choices[picked[0]] : picked.map((index) => choices[index]),
        hint,
        explanation: explanation.trim(),
        difficulty,
        questionCategory: trimmedQuestionCategory,
      };
      if (editingItemId) {
        const saved = await adminApi.updateWorkbookItem(workbook.id, editingItemId, payload);
        const feedback = saveFeedback(saved.embeddingPending, "문제 수정 완료");
        showToast(feedback.message, feedback.tone);
      } else {
        const saved = await adminApi.createWorkbookItem(workbook.id, payload);
        const feedback = saveFeedback(saved.embeddingPending, "문제 생성 완료");
        showToast(feedback.message, feedback.tone);
      }
      resetItemForm(true);
      localStorage.removeItem(`aws-quiz-item-draft:${workbook.id}`);
      await loadItems(workbook.id);
      await onChanged();
    } catch (err) {
      showToast(getApiErrorMessage(err, "문제 저장 실패"), "error");
    } finally {
      setSavingItem(false);
    }
  };

  const recommendQuestionCategory = async () => {
    if (!isApiConfigured()) return;
    const trimmedQuestionDescription = questionDescription.trim();
    if (!trimmedQuestionDescription) return;
    const allChoices = choiceValues.slice(0, choiceCount).map((choice) => choice.trim());
    const choices = allChoices.filter(Boolean);
    const selectedAnswer =
      answerIndexes.find((index) => index >= 0 && index < allChoices.length) !== undefined
        ? allChoices[answerIndexes.find((index) => index >= 0 && index < allChoices.length) as number]
        : "";
    setRecommendingCategory(true);
    setCategoryRecommendations([]);
    try {
      const data = await adminApi.recommendQuestionCategory({
        questionDescription: trimmedQuestionDescription,
        choices,
        answer: selectedAnswer,
        hint,
        difficulty,
        categories: categories.map((category) => ({ value: category })),
      });
      const recommendations = Array.isArray(data) ? data : [];
      setCategoryRecommendations(recommendations);
      if (recommendations.length > 0) setQuestionCategory(recommendations[0].category);
      else showToast("추천 카테고리를 찾지 못했습니다.", "warning");
    } catch (err) {
      showToast(getApiErrorMessage(err, "카테고리 추천 실패"), "error");
    } finally {
      setRecommendingCategory(false);
    }
  };

  const onSaveItem = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (editingItemId) {
      setConfirm({
        type: "saveItemEdit",
        message: `${questionNumber}번 문제 수정 내용을 저장하시겠습니까?`,
      });
      return;
    }
    await saveItem();
  };

  const deleteItem = async (itemId: string) => {
    if (!isApiConfigured() || !workbook) return;
    try {
      const target = items.find((item) => item.id === itemId);
      const deletedNumber = target?.questionNumber ?? 0;
      await adminApi.deleteWorkbookItem(workbook.id, itemId);
      if (editingItemId === itemId) resetItemForm();
      setItems((prev) =>
        prev
          .filter((item) => item.id !== itemId)
          .map((item) =>
            deletedNumber > 0 && item.questionNumber > deletedNumber
              ? { ...item, questionNumber: item.questionNumber - 1 }
              : item,
          )
          .sort((a, b) => a.questionNumber - b.questionNumber),
      );
      showToast("문제 삭제 완료", "success");
      await loadItems(workbook.id);
      await onChanged();
    } catch (err) {
      showToast(getApiErrorMessage(err, "문제 삭제 실패"), "error");
    }
  };

  const onConfirm = async () => {
    const current = confirm;
    setConfirm(null);
    if (!current) return;
    if (current.type === "deleteItem" && current.itemId) await deleteItem(current.itemId);
    if (current.type === "saveItemEdit") await saveItem();
  };

  return (
    <section className="rounded-lg border border-border-default bg-surface p-4 shadow-card">
      <h3 className="text-base font-semibold text-fg">
        문제 관리 {workbook ? `- ${workbook.title}` : ""}
      </h3>
      <p className="mt-1 text-xs text-warning">{itemFormMode}</p>
      {atNewItemLimit ? (
        <p className="mt-2 text-xs text-warning">
          목표 문항 수({workbook?.questionCount}문항)를 모두 채웠습니다. 새 문항을 추가하려면
          상단에서 목표 문항 수를 늘리거나 기존 문항을 삭제하세요.
        </p>
      ) : null}
      {workbook ? (
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-border-default bg-surface-2 px-3 py-2 text-xs text-fg-muted">
          <span>선택 문제집: {workbook.title}</span>
          <span className="text-fg-subtle">/ 목표 문항 수 {workbook.questionCount}</span>
          {onClear ? (
            <button
              type="button"
              onClick={onClear}
              className="cursor-pointer rounded border border-border-strong px-2 py-1 text-xs text-fg hover:bg-surface-hover"
            >
              선택 해제
            </button>
          ) : null}
        </div>
      ) : (
        <p className="mt-3 text-sm text-fg-muted">
          왼쪽 목록에서 문제집을 선택하면 문제 CRUD를 사용할 수 있습니다.
        </p>
      )}
      {workbook ? (
        <>
          {editingItemId ? (
            <div className="mt-3 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-warning">
              {questionNumber}번 문제를 수정 중입니다. 저장하거나 수정을 취소하면 새 문제 작성으로
              돌아갑니다.
            </div>
          ) : (
            <p className="mt-3 text-xs text-fg-subtle">
              초안은 이 브라우저에 자동 저장됩니다. Ctrl+Enter 또는 Ctrl+S로 저장, 입력란 밖에서는
              1–8로 정답을 고릅니다.
            </p>
          )}
          <form id="quiz-item-form" noValidate onSubmit={onSaveItem} className="mt-3 grid gap-2 md:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs font-medium text-fg">
              문제 번호
              <input
                type="number"
                min={1}
                value={questionNumber}
                readOnly
                className="rounded-lg border border-border-default bg-surface px-3 py-2 text-fg-muted"
                required
              />
            </label>
            <div className="flex flex-col gap-2">
              <label className="text-xs font-medium text-fg" htmlFor="question-category">
                문제 종류
              </label>
              <div className="flex gap-2">
                <input
                  id="question-category"
                  list="question-category-options"
                  type="text"
                  value={questionCategory}
                  onChange={(e) => setQuestionCategory(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.category)}
                  className={`min-w-0 flex-1 rounded-lg border bg-surface-2 px-3 py-2 text-sm text-fg placeholder:text-fg-subtle focus:border-primary focus:outline-none ${fieldErrors.category ? "border-danger" : "border-border-default"}`}
                  placeholder={
                    categories.length > 0 ? "기존 카테고리 선택 또는 직접 입력" : "카테고리를 직접 입력"
                  }
                  required
                />
                <datalist id="question-category-options">
                  {categories.map((category) => (
                    <option key={category} value={category} />
                  ))}
                </datalist>
                <button
                  type="button"
                  onClick={() => void recommendQuestionCategory()}
                  disabled={!questionDescription.trim() || categories.length === 0 || recommendingCategory}
                  className="shrink-0 cursor-pointer rounded-lg bg-ai px-3 py-2 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {recommendingCategory ? "추천 중..." : "AI 추천"}
                </button>
              </div>
              {categories.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {categories.map((category) => (
                    <button
                      key={category}
                      type="button"
                      onClick={() => setQuestionCategory(category)}
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        questionCategory === category ? "bg-ai text-white" : "bg-ai-soft text-ai"
                      }`}
                    >
                      {category}
                    </button>
                  ))}
                </div>
              ) : null}
              {fieldErrors.category ? <p className="text-xs text-danger">{fieldErrors.category}</p> : null}
            </div>
            {categoryRecommendations.length > 0 ? (
              <div className="md:col-span-2 rounded-lg border border-ai/40 bg-ai/10 p-3">
                <p className="text-xs font-medium text-ai">임베딩 유사도 기반 카테고리 Top 3</p>
                <div className="mt-2 grid gap-2 md:grid-cols-3">
                  {categoryRecommendations.map((item, index) => (
                    <button
                      key={`${item.category}-${index}`}
                      type="button"
                      onClick={() => setQuestionCategory(item.category)}
                      className={`cursor-pointer rounded-lg border px-3 py-2 text-left text-xs transition ${
                        questionCategory === item.category
                          ? "border-ai bg-ai/20 text-ai"
                          : "border-border-default bg-surface-2 text-fg-muted hover:border-ai/50"
                      }`}
                    >
                      <span className="font-semibold">
                        {index + 1}. {item.category}
                      </span>
                      <span className="mt-1 block text-xs text-fg-muted">
                        점수 {(item.score * 100).toFixed(1)}점 · 유사 문제 {item.similarQuestionCount ?? 0}개
                      </span>
                      <span className="mt-1 block text-xs text-fg-subtle">
                        최고 {((item.maxSimilarity ?? 0) * 100).toFixed(1)}% / 평균{" "}
                        {((item.averageSimilarity ?? 0) * 100).toFixed(1)}%
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
            <label className="md:col-span-2 text-xs font-medium text-fg" htmlFor="question-description">
              문제 설명
            </label>
            <textarea
              id="question-description"
              ref={textareaRef}
              value={questionDescription}
              aria-invalid={Boolean(fieldErrors.description)}
              onChange={(e) => {
                setQuestionDescription(e.target.value);
                setCategoryRecommendations([]);
                autoGrow(e.target);
              }}
              onFocus={(e) => autoGrow(e.target)}
              placeholder="문제 설명"
              className={`md:col-span-2 min-h-20 resize-none rounded-lg border bg-surface-2 px-3 py-2 text-sm text-fg placeholder:text-fg-subtle focus:border-primary focus:outline-none ${fieldErrors.description ? "border-danger" : "border-border-default"}`}
            />
            {fieldErrors.description ? (
              <p className="md:col-span-2 text-xs text-danger">{fieldErrors.description}</p>
            ) : null}
            <div className="md:col-span-2">
              <div className="mb-2 flex items-center justify-between gap-2">
                <label className="text-xs font-medium text-fg">보기 (정답 선택)</label>
                <button
                  type="button"
                  onClick={addChoice}
                  disabled={choiceCount >= 8}
                  className="flex items-center gap-1 rounded-lg bg-primary/10 px-2 py-1 text-xs font-medium text-primary-text hover:bg-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  보기 추가
                </button>
              </div>
              <div className="space-y-2">
                {Array.from({ length: choiceCount }, (_, idx) => (
                  <div key={`choice-row-${idx}`} className="flex items-center gap-2">
                    <label
                      className={`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded border-2 transition ${
                        answerIndexes.includes(idx)
                          ? "border-success bg-success text-white"
                          : "border-border-strong bg-surface hover:border-primary"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={answerIndexes.includes(idx)}
                        onChange={() =>
                          setAnswerIndexes((prev) =>
                            prev.includes(idx) ? prev.filter((index) => index !== idx) : [...prev, idx],
                          )
                        }
                        className="sr-only"
                        aria-label={`${idx + 1}번을 정답으로 선택`}
                      />
                      <span className="text-xs font-semibold">{idx + 1}</span>
                    </label>
                    <input
                      type="text"
                      aria-label={`${idx + 1}번 보기`}
                      value={choiceValues[idx] ?? ""}
                      onChange={(e) => {
                        const value = e.target.value;
                        setChoiceValues((prev) => {
                          const next = [...prev];
                          next[idx] = value;
                          return next;
                        });
                      }}
                      placeholder={`${idx + 1}번 보기 내용`}
                      className="min-w-0 flex-1 rounded-lg border border-border-default bg-surface-2 px-3 py-2 text-sm text-fg placeholder:text-fg-subtle focus:border-primary focus:outline-none"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => removeChoice(idx)}
                      disabled={choiceCount <= 2}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border-default text-fg-muted transition hover:border-danger hover:bg-danger/10 hover:text-danger disabled:cursor-not-allowed disabled:opacity-30"
                      title="보기 삭제"
                      aria-label={`${idx + 1}번 보기 삭제`}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-xs text-fg-subtle">
                번호를 여러 개 고를 수 있습니다.{" "}
                {answerIndexes.length > 0
                  ? `현재 정답: ${answerIndexes
                      .slice()
                      .sort((a, b) => a - b)
                      .map((index) => index + 1)
                      .join(", ")}번`
                  : "정답을 선택해주세요."}
              </p>
              {fieldErrors.choices ? <p className="text-xs text-danger">{fieldErrors.choices}</p> : null}
              {fieldErrors.answer ? <p className="text-xs text-danger">{fieldErrors.answer}</p> : null}
            </div>
            <div className="grid gap-2">
              <label className="text-xs font-medium text-fg" htmlFor="question-difficulty">
                난이도
              </label>
              <select
                id="question-difficulty"
                value={difficulty}
                aria-invalid={Boolean(fieldErrors.difficulty)}
                onChange={(e) => setDifficulty(e.target.value)}
                className={`rounded-lg border bg-surface-2 px-3 py-2 text-sm text-fg focus:border-primary focus:outline-none ${fieldErrors.difficulty ? "border-danger" : "border-border-default"}`}
              >
                <option value="">난이도 선택</option>
                <option value="상">상</option>
                <option value="중">중</option>
                <option value="하">하</option>
              </select>
              {fieldErrors.difficulty ? <p className="text-xs text-danger">{fieldErrors.difficulty}</p> : null}
            </div>
            <label className="md:col-span-2 text-xs font-medium text-fg" htmlFor="question-hint">
              힌트 (선택)
            </label>
            <input
              id="question-hint"
              type="text"
              value={hint}
              onChange={(e) => setHint(e.target.value)}
              placeholder="힌트 (선택)"
              className="md:col-span-2 rounded-lg border border-border-default bg-surface-2 px-3 py-2 text-sm text-fg placeholder:text-fg-subtle focus:border-primary focus:outline-none"
            />
            <label className="md:col-span-2 text-xs font-medium text-fg" htmlFor="question-explanation">
              해설 (선택)
            </label>
            <textarea
              id="question-explanation"
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="채점 후 보여줄 해설"
              className="md:col-span-2 min-h-20 rounded-lg border border-border-default bg-surface-2 px-3 py-2 text-sm text-fg placeholder:text-fg-subtle focus:border-primary focus:outline-none"
            />
            <button
              type="submit"
              disabled={savingItem || atNewItemLimit}
              className="cursor-pointer rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-fg hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {savingItem ? "저장 중..." : editingItemId ? "문제 수정 저장" : "문제 생성"}
            </button>
            {editingItemId ? (
              <button
                type="button"
                onClick={() => resetItemForm()}
                className="cursor-pointer rounded-lg border border-border-strong px-3 py-2 text-sm text-fg hover:bg-surface-hover"
              >
                수정 취소
              </button>
            ) : null}
          </form>

          <section className="mt-4 rounded-lg border border-border-default bg-surface-2 p-4" aria-label="실시간 미리보기">
            <p className="text-xs font-semibold text-fg-muted">실시간 미리보기</p>
            <p className="mt-2 text-sm font-medium leading-relaxed text-fg">
              {questionNumber}번. {questionDescription.trim() || "문제 설명이 여기에 표시됩니다."}
            </p>
            <ul className="mt-3 flex flex-col gap-1.5">
              {choiceValues.slice(0, choiceCount).map((choice, idx) => {
                const selected = answerIndexes.includes(idx);
                return (
                  <li
                    key={`preview-${idx}`}
                    className={`rounded-lg border px-3 py-2 text-sm ${
                      selected
                        ? "border-success/50 bg-success-soft font-medium text-success"
                        : "border-border-default bg-surface text-fg-muted"
                    }`}
                  >
                    {idx + 1}. {choice.trim() || "(보기 내용)"}
                    {selected ? " · 정답" : ""}
                  </li>
                );
              })}
            </ul>
          </section>

          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="정답률 필터">
            {(
              [
                ["", "전체"],
                ["low", "정답률 낮음"],
                ["high", "정답률 높음"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={label}
                type="button"
                aria-pressed={accuracyFilter === value}
                onClick={() => {
                  setAccuracyFilter(value);
                  if (workbook) void loadItems(workbook.id, value);
                }}
                className={`rounded-lg border px-2.5 py-1 text-xs ${
                  accuracyFilter === value
                    ? "border-primary bg-primary-soft text-fg"
                    : "border-border-strong text-fg-muted"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="mt-3 max-h-[340px] space-y-2 overflow-y-auto pr-1">
            {items.map((item) => (
              <article key={item.id} className="rounded-lg border border-border-default bg-surface-2 px-3 py-3">
                <p className="text-sm font-medium text-fg">
                  {item.questionNumber}번. {item.questionDescription}
                </p>
                <p className="mt-1 text-xs text-fg-muted">
                  난이도: {item.difficulty} / 종류: {item.questionCategory} / 정답:{" "}
                  {Array.isArray(item.answer) ? item.answer.join(", ") : item.answer}
                </p>
                {item.stats ? (
                  <p className="mt-1 text-xs text-fg-subtle">
                    응시 {item.stats.attemptCount} · 정답률{" "}
                    {item.stats.accuracy == null ? "-" : `${item.stats.accuracy}%`} · 최다 오답{" "}
                    {item.stats.topWrongChoice == null
                      ? "-"
                      : Array.isArray(item.stats.topWrongChoice)
                        ? item.stats.topWrongChoice.join(", ")
                        : item.stats.topWrongChoice}{" "}
                    · 미처리 신고 {item.stats.openReportCount}
                  </p>
                ) : null}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingItemId(item.id);
                      setQuestionNumber(item.questionNumber);
                      setQuestionDescription(item.questionDescription);
                      const nextChoiceCount = Math.max(2, item.choices.length);
                      setChoiceCount(nextChoiceCount);
                      setChoiceValues(item.choices);
                      const answers = Array.isArray(item.answer) ? item.answer : [item.answer];
                      setAnswerIndexes(
                        answers
                          .map((answer) => item.choices.findIndex((choice) => choice === answer))
                          .filter((index) => index >= 0),
                      );
                      setHint(item.hint ?? "");
                      setExplanation(item.explanation ?? "");
                      setDifficulty(item.difficulty);
                      setQuestionCategory(item.questionCategory);
                      setCategoryRecommendations([]);
                    }}
                    className="cursor-pointer rounded border border-border-strong px-2 py-1 text-xs text-fg hover:bg-surface-hover"
                  >
                    이 문제 수정
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirm({
                        type: "deleteItem",
                        itemId: item.id,
                        message: `${item.questionNumber}번 문제를 정말 삭제하시겠습니까?`,
                      })
                    }
                    className="cursor-pointer rounded bg-danger/20 px-2 py-1 text-xs text-danger hover:bg-danger/30"
                  >
                    삭제
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      ) : null}
      <ConfirmDialog
        open={Boolean(confirm)}
        message={confirm?.message ?? ""}
        onCancel={() => setConfirm(null)}
        onConfirm={() => void onConfirm()}
      />
    </section>
  );
}
