"use client";

import { adminApi, getApiErrorMessage, isApiConfigured } from "@/lib/api";
import type {
  AdminQuestionItem,
  CategoryRecommendation,
  Workbook,
  WorkbookAccuracy,
} from "@/lib/api";
import Link from "next/link";
import { formatDateTimeSeoul } from "@/lib/date-kst";
import type { FormEvent } from "react";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { showToast } from "@/components/toast";

type AuthUser = {
  id: number;
  email: string;
  name: string;
  role: "user" | "admin";
};
type QuestionItem = AdminQuestionItem & { questionId?: string };

type CategoryRecommendationResponse = CategoryRecommendation & {
  maxSimilarity?: number;
  averageSimilarity?: number;
  similarQuestionCount?: number;
  reason?: string;
};

const ACCESS_TOKEN_KEY = process.env.NEXT_PUBLIC_AUTH_TOKEN_KEY;
const AUTH_USER_KEY = process.env.NEXT_PUBLIC_AUTH_USER_KEY;
const subscribeNoop = () => () => {};

const wbLatestTime = (wb: Workbook) => {
  const u = wb.updatedAt ? new Date(wb.updatedAt).getTime() : NaN;
  const c = wb.createdAt ? new Date(wb.createdAt).getTime() : NaN;
  if (!Number.isNaN(u)) return u;
  if (!Number.isNaN(c)) return c;
  return 0;
};

export default function AdminWorkbookPage() {
  const isHydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
  const [workbooks, setWorkbooks] = useState<Workbook[]>([]);
  const [accuracyRows, setAccuracyRows] = useState<WorkbookAccuracy[]>([]);
  const [items, setItems] = useState<QuestionItem[]>([]);
  const [selectedWorkbookId, setSelectedWorkbookId] = useState("");
  const [searchKeyword, setSearchKeyword] = useState("");

  const [certificationType, setCertificationType] = useState("");
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [questionCount, setQuestionCount] = useState(20);
  const [editingWorkbookId, setEditingWorkbookId] = useState("");

  const [questionNumber, setQuestionNumber] = useState(1);
  const [questionDescription, setQuestionDescription] = useState("");
  const [choiceCount, setChoiceCount] = useState(4);
  const [choiceValues, setChoiceValues] = useState<string[]>(["", "", "", ""]);
  const [answerNumber, setAnswerNumber] = useState("");
  const [hint, setHint] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [questionCategory, setQuestionCategory] = useState("");
  const [usedQuestionCategories, setUsedQuestionCategories] = useState<
    string[]
  >([]);
  const [editingItemId, setEditingItemId] = useState("");
  const [recommendingCategory, setRecommendingCategory] = useState(false);
  const [categoryRecommendations, setCategoryRecommendations] = useState<
    CategoryRecommendationResponse[]
  >([]);

  const [saving, setSaving] = useState(false);
  const [savingItem, setSavingItem] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [menuWorkbookId, setMenuWorkbookId] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmMode, setConfirmMode] = useState("");
  const [confirmMessage, setConfirmMessage] = useState("");
  const [confirmWorkbookId, setConfirmWorkbookId] = useState("");
  const [confirmItemId, setConfirmItemId] = useState("");

  const auth = (() => {
    if (!isHydrated || !isApiConfigured() || !ACCESS_TOKEN_KEY || !AUTH_USER_KEY) {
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
  const authRole = auth.user?.role ?? null;

  const resetWorkbookForm = () => {
    setCertificationType("");
    setTitle("");
    setSummary("");
    setQuestionCount(20);
    setEditingWorkbookId("");
  };

  const resetItemForm = (keepMetadata = false) => {
    setQuestionNumber(1);
    setQuestionDescription("");
    setChoiceCount(4);
    setChoiceValues(["", "", "", ""]);
    setAnswerNumber("");
    setHint("");
    if (!keepMetadata) {
      setDifficulty("");
      setQuestionCategory("");
    }
    setEditingItemId("");
    setCategoryRecommendations([]);
    setFieldErrors({});
  };

  const addChoice = () => {
    if (choiceCount >= 8) return;
    setChoiceCount((c) => c + 1);
    setChoiceValues((prev) => [...prev, ""]);
  };

  const removeChoice = (idx: number) => {
    if (choiceCount <= 2) return;
    setChoiceCount((c) => c - 1);
    setChoiceValues((prev) => prev.filter((_, i) => i !== idx));
    const selectedIdx = Number(answerNumber) - 1;
    if (idx === selectedIdx) {
      setAnswerNumber("");
    } else if (idx < selectedIdx) {
      setAnswerNumber(String(selectedIdx));
    }
  };

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const autoGrow = (el: HTMLTextAreaElement) => {
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  };

  const loadItems = async (workbookId: string) => {
    if (!isApiConfigured() || !auth.token || authRole !== "admin") return;
    try {
      const data = await adminApi.getWorkbookItems(workbookId);
      const list = (Array.isArray(data) ? data : []).sort(
        (a, b) => a.questionNumber - b.questionNumber,
      );
      setItems(list);
      if (!editingItemId) {
        const cap =
          workbooks.find((w) => w.id === workbookId)?.questionCount ?? 0;
        const lastNumber =
          list.length > 0
            ? Math.max(...list.map((item) => item.questionNumber))
            : 0;
        if (cap > 0 && list.length >= cap) {
          setQuestionNumber(cap);
        } else {
          setQuestionNumber(lastNumber + 1);
        }
      }
    } catch {
      setItems([]);
      if (!editingItemId) {
        setQuestionNumber(1);
      }
    }
  };

  const loadData = useCallback(async () => {
    if (!isApiConfigured() || !auth.token || authRole !== "admin") return;
    try {
      const [workbooks, accuracyRows, categories] = await Promise.all([
        adminApi.getWorkbooks(),
        adminApi.getWorkbookAccuracy(),
        adminApi.getQuestionCategories(),
      ]);
      setWorkbooks(Array.isArray(workbooks) ? workbooks : []);
      setAccuracyRows(Array.isArray(accuracyRows) ? accuracyRows : []);
      setUsedQuestionCategories(Array.isArray(categories) ? categories : []);
    } catch (err) {
      const text = getApiErrorMessage(err, "문제집 정보를 불러오지 못했습니다.");
      showToast(text || "문제집 정보를 불러오지 못했습니다.", "error");
      setWorkbooks([]);
      setAccuracyRows([]);
      setUsedQuestionCategories([]);
    }
  }, [auth.token, authRole]);

  useEffect(() => {
    if (!isApiConfigured() || !auth.token || authRole !== "admin") return;
    void loadData();
  }, [auth.token, authRole, loadData]);

  const saveWorkbook = async () => {
    if (!isApiConfigured() || !auth.token || authRole !== "admin") return;
    setSaving(true);
    try {
      if (editingWorkbookId) {
        await adminApi.updateWorkbook(editingWorkbookId, {
          certificationType,
          title,
          summary,
          questionCount,
        });
        showToast("문제집 수정 완료", "success");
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
      const text = getApiErrorMessage(err, "문제집 생성 실패");
      showToast(text || "문제집 생성 실패", "error");
    } finally {
      setSaving(false);
    }
  };
  const onCreateWorkbook = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (editingWorkbookId) {
      setConfirmMode("saveWorkbookEdit");
      setConfirmMessage("문제집 수정 내용을 저장하시겠습니까?");
      setConfirmWorkbookId("");
      setConfirmItemId("");
      setConfirmOpen(true);
      return;
    }
    await saveWorkbook();
  };

  const onDeleteWorkbook = async (workbookId: string) => {
    if (!isApiConfigured() || !auth.token || authRole !== "admin") return;
    try {
      await adminApi.deleteWorkbook(workbookId);
      if (selectedWorkbookId === workbookId) {
        setSelectedWorkbookId("");
        setItems([]);
      }
      if (editingWorkbookId === workbookId) {
        resetWorkbookForm();
      }
      showToast("문제집 삭제 완료", "success");
      await loadData();
    } catch (err) {
      const text = getApiErrorMessage(err, "문제집 삭제 실패");
      showToast(text || "문제집 삭제 실패", "error");
    }
  };

  const saveItem = async () => {
    if (
      !isApiConfigured() ||
      !auth.token ||
      authRole !== "admin" ||
      !selectedWorkbookId
    )
      return;
    if (
      !editingItemId &&
      selectedWorkbook &&
      items.length >= selectedWorkbook.questionCount
    ) {
      showToast(
        "목표 문항 수를 모두 채웠습니다. 새 문항을 추가하려면 목표 문항 수를 늘리거나 기존 문항을 삭제하세요.",
        "error",
      );
      return;
    }
    const choices = choiceValues
      .slice(0, choiceCount)
      .map((choice) => choice.trim());
    const answerIndex = Number(answerNumber) - 1;
    const trimmedQuestionCategory = questionCategory.trim();
    const nextErrors: Record<string, string> = {};
    if (!questionDescription.trim()) {
      nextErrors.description = "문제 설명을 입력해주세요.";
    }
    if (choices.some((choice) => !choice)) {
      nextErrors.choices = "비어 있는 보기가 있습니다.";
    }
    if (
      !Number.isInteger(answerIndex) ||
      answerIndex < 0 ||
      answerIndex >= choices.length
    ) {
      nextErrors.answer = "정답 보기의 번호를 선택해주세요.";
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
        questionNumber,
        questionDescription,
        choices,
        answer: choices[answerIndex],
        hint,
        difficulty,
        questionCategory: trimmedQuestionCategory,
      };
      if (editingItemId) {
        await adminApi.updateWorkbookItem(selectedWorkbookId, editingItemId, payload);
        showToast("문제 수정 완료", "success");
      } else {
        await adminApi.createWorkbookItem(selectedWorkbookId, payload);
        showToast("문제 생성 완료", "success");
      }
      resetItemForm(true);
      setFieldErrors({});
      localStorage.removeItem(`aws-quiz-item-draft:${selectedWorkbookId}`);
      await loadItems(selectedWorkbookId);
      await loadData();
    } catch (err) {
      const text = getApiErrorMessage(err, "문제 저장 실패");
      showToast(text || "문제 저장 실패", "error");
    } finally {
      setSavingItem(false);
    }
  };

  const recommendQuestionCategory = async () => {
    if (!isApiConfigured() || !auth.token || authRole !== "admin") return;
    const trimmedQuestionDescription = questionDescription.trim();
    if (!trimmedQuestionDescription) return;

    const allChoices = choiceValues
      .slice(0, choiceCount)
      .map((choice) => choice.trim());
    const choices = allChoices.filter(Boolean);
    const answerIndex = Number(answerNumber) - 1;
    const selectedAnswer =
      Number.isInteger(answerIndex) &&
      answerIndex >= 0 &&
      answerIndex < allChoices.length
        ? allChoices[answerIndex]
        : "";

    setRecommendingCategory(true);
    setCategoryRecommendations([]);
    try {
      const categoryCandidates = usedQuestionCategories.map((category) => ({
        value: category,
      }));
      const data = await adminApi.recommendQuestionCategory({
        questionDescription: trimmedQuestionDescription,
        choices,
        answer: selectedAnswer,
        hint,
        difficulty,
        categories: categoryCandidates,
      });
      const recommendations = Array.isArray(data) ? data : [];
      setCategoryRecommendations(recommendations);
      if (recommendations.length > 0) {
        setQuestionCategory(recommendations[0].category);
      } else {
        showToast("추천 카테고리를 찾지 못했습니다.", "warning");
      }
    } catch (err) {
      const text = getApiErrorMessage(err, "카테고리 추천 실패");
      showToast(text || "카테고리 추천 실패", "error");
    } finally {
      setRecommendingCategory(false);
    }
  };

  const onSaveItem = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (editingItemId) {
      setConfirmMode("saveItemEdit");
      setConfirmMessage(
        `${questionNumber}번 문제 수정 내용을 저장하시겠습니까?`,
      );
      setConfirmWorkbookId("");
      setConfirmItemId("");
      setConfirmOpen(true);
      return;
    }
    await saveItem();
  };

  const onDeleteItem = async (itemId: string) => {
    if (
      !isApiConfigured() ||
      !auth.token ||
      authRole !== "admin" ||
      !selectedWorkbookId
    )
      return;
    try {
      const target = items.find((item) => item.id === itemId);
      const deletedNumber = target?.questionNumber ?? 0;
      await adminApi.deleteWorkbookItem(selectedWorkbookId, itemId);
      if (editingItemId === itemId) {
        resetItemForm();
      }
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
      await loadItems(selectedWorkbookId);
    } catch (err) {
      const text = getApiErrorMessage(err, "문제 삭제 실패");
      showToast(text || "문제 삭제 실패", "error");
    }
  };

  const accuracyMap = useMemo(() => {
    const map = new Map<string, WorkbookAccuracy>();
    for (const row of accuracyRows) {
      map.set(row.workbookId, row);
    }
    return map;
  }, [accuracyRows]);

  const filteredWorkbooks = useMemo(() => {
    const q = searchKeyword.trim().toLowerCase();
    const list = !q
      ? workbooks
      : workbooks.filter((wb) => {
          return (
            wb.title.toLowerCase().includes(q) ||
            wb.certificationType.toLowerCase().includes(q) ||
            wb.summary.toLowerCase().includes(q)
          );
        });
    return [...list].sort((a, b) => wbLatestTime(b) - wbLatestTime(a));
  }, [workbooks, searchKeyword]);

  const selectedWorkbook = useMemo(
    () => workbooks.find((wb) => wb.id === selectedWorkbookId) ?? null,
    [workbooks, selectedWorkbookId],
  );
  const atNewItemLimit = useMemo(() => {
    if (!selectedWorkbook || editingItemId) return false;
    return items.length >= selectedWorkbook.questionCount;
  }, [selectedWorkbook, items.length, editingItemId]);
  const workbookFormMode = editingWorkbookId
    ? "문제집 정보 수정 모드"
    : "새 문제집 생성 모드";
  const itemFormMode = !selectedWorkbookId
    ? "문제집 선택 필요"
    : editingItemId
      ? "문제 수정 모드"
      : "새 문제 생성 모드";

  useEffect(() => {
    if (!selectedWorkbookId || editingItemId) return;
    try {
      const raw = localStorage.getItem(`aws-quiz-item-draft:${selectedWorkbookId}`);
      if (!raw) return;
      const draft = JSON.parse(raw) as {
        questionDescription?: string;
        choiceValues?: string[];
        choiceCount?: number;
        answerNumber?: string;
        hint?: string;
        difficulty?: string;
        questionCategory?: string;
      };
      if (draft.questionDescription) setQuestionDescription(draft.questionDescription);
      if (Array.isArray(draft.choiceValues) && draft.choiceValues.length >= 2) {
        setChoiceValues(draft.choiceValues);
        setChoiceCount(draft.choiceCount ?? draft.choiceValues.length);
      }
      if (draft.answerNumber) setAnswerNumber(draft.answerNumber);
      if (draft.hint) setHint(draft.hint);
      if (draft.difficulty) setDifficulty(draft.difficulty);
      if (draft.questionCategory) setQuestionCategory(draft.questionCategory);
    } catch {
      /* 손상된 초안은 무시 */
    }
  }, [selectedWorkbookId, editingItemId]);

  useEffect(() => {
    if (!selectedWorkbookId || editingItemId) return;
    const hasContent =
      questionDescription.trim().length > 0 ||
      choiceValues.some((choice) => choice.trim()) ||
      hint.trim().length > 0;
    if (!hasContent) return;
    const handle = window.setTimeout(() => {
      localStorage.setItem(
        `aws-quiz-item-draft:${selectedWorkbookId}`,
        JSON.stringify({
          questionDescription,
          choiceValues,
          choiceCount,
          answerNumber,
          hint,
          difficulty,
          questionCategory,
        }),
      );
    }, 500);
    return () => window.clearTimeout(handle);
  }, [
    selectedWorkbookId,
    editingItemId,
    questionDescription,
    choiceValues,
    choiceCount,
    answerNumber,
    hint,
    difficulty,
    questionCategory,
  ]);

  useEffect(() => {
    setFieldErrors((prev) => {
      if (Object.keys(prev).length === 0) return prev;
      const next = { ...prev };
      const choices = choiceValues.slice(0, choiceCount).map((choice) => choice.trim());
      const answerIndex = Number(answerNumber) - 1;
      if (next.description && questionDescription.trim()) delete next.description;
      if (next.choices && choices.every((choice) => choice)) delete next.choices;
      if (
        next.answer &&
        Number.isInteger(answerIndex) &&
        answerIndex >= 0 &&
        answerIndex < choices.length &&
        choices[answerIndex]
      ) {
        delete next.answer;
      }
      if (next.difficulty && difficulty) delete next.difficulty;
      if (next.category && questionCategory.trim()) delete next.category;
      return Object.keys(next).length === Object.keys(prev).length ? prev : next;
    });
  }, [questionDescription, choiceValues, choiceCount, answerNumber, difficulty, questionCategory]);

  useEffect(() => {
    if (!selectedWorkbookId) return;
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
        setAnswerNumber(String(num));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedWorkbookId, choiceCount]);

  const totalAttempts = useMemo(
    () => accuracyRows.reduce((acc, row) => acc + row.attemptCount, 0),
    [accuracyRows],
  );
  const avgAccuracy = useMemo(() => {
    if (accuracyRows.length === 0) return 0;
    const sum = accuracyRows.reduce((acc, row) => acc + row.accuracy, 0);
    return Number((sum / accuracyRows.length).toFixed(1));
  }, [accuracyRows]);
  const setWorkbookStatus = async (
    workbookId: string,
    status: "draft" | "published",
  ) => {
    if (!isApiConfigured() || !auth.token || authRole !== "admin") return;
    try {
      await adminApi.updateWorkbook(workbookId, { status });
      showToast(
        status === "published"
          ? "게시되었습니다."
          : "게시가 취소되었습니다. (이용자 목록에서 숨깁니다)",
        "success",
      );
      await loadData();
    } catch (err) {
      const text = getApiErrorMessage(err, "상태를 변경하지 못했습니다.");
      showToast(text || "상태를 변경하지 못했습니다.", "error");
    }
  };

  const onConfirmAction = async () => {
    const mode = confirmMode;
    const workbookId = confirmWorkbookId;
    const itemId = confirmItemId;
    setConfirmOpen(false);
    if (mode === "publishWorkbook" && workbookId) {
      await setWorkbookStatus(workbookId, "published");
      return;
    }
    if (mode === "unpublishWorkbook" && workbookId) {
      await setWorkbookStatus(workbookId, "draft");
      return;
    }
    if (mode === "deleteWorkbook" && workbookId) {
      await onDeleteWorkbook(workbookId);
      return;
    }
    if (mode === "deleteItem" && itemId) {
      await onDeleteItem(itemId);
      return;
    }
    if (mode === "saveWorkbookEdit") {
      await saveWorkbook();
      return;
    }
    if (mode === "saveItemEdit") {
      await saveItem();
    }
  };

  if (!isHydrated) {
    return (
      <main className="flex flex-1 items-center justify-center bg-canvas text-fg-muted">
        확인 중...
      </main>
    );
  }

  if (!isApiConfigured() || !ACCESS_TOKEN_KEY || !AUTH_USER_KEY) {
    return (
      <main className="flex flex-1 items-center justify-center bg-canvas text-fg-muted">
        환경변수 설정을 확인해주세요.
      </main>
    );
  }

  if (!auth.token || !auth.user || authRole !== "admin") {
    return (
      <main className="flex flex-1 items-center justify-center bg-canvas px-4">
        <div className="w-full max-w-md rounded-lg border border-border-default bg-surface p-6 text-center shadow-card">
          <h1 className="text-lg font-semibold text-fg">
            Admin 접근 제한
          </h1>
          <p className="mt-2 text-sm text-fg-muted">
            관리자 계정으로 로그인해야 합니다.
          </p>
          <div className="mt-4 flex items-center justify-center gap-3">
            <Link
              href="/login"
              className="rounded-md border border-border-strong px-3 py-1.5 text-sm text-fg hover:bg-surface-hover"
            >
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
          <Link
            href="/admin"
            className="rounded-lg border border-border-default px-3 py-2 text-sm text-fg hover:bg-surface-hover"
          >
            통계
          </Link>
          <Link
            href="/admin/notice"
            className="rounded-lg border border-border-default px-3 py-2 text-sm text-fg hover:bg-surface-hover"
          >
            공지
          </Link>
          <Link
            href="/admin/workbook"
            className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-fg"
          >
            문제집
          </Link>
        </div>
      </aside>

      <nav className="flex border-b border-border-default bg-surface md:hidden">
        <Link href="/admin" className="flex-1 px-4 py-3 text-center text-sm text-fg-muted hover:bg-surface-hover">
          통계
        </Link>
        <Link href="/admin/notice" className="flex-1 px-4 py-3 text-center text-sm text-fg-muted hover:bg-surface-hover">
          공지
        </Link>
        <Link href="/admin/workbook" className="flex-1 border-b-2 border-primary bg-primary/10 px-4 py-3 text-center text-sm font-medium text-primary-text">
          문제집
        </Link>
      </nav>

      <section className="flex-1 p-4 md:p-6">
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
          <section className="rounded-lg border border-border-default bg-surface p-4 shadow-card">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-fg">문제집 목록</h2>
              <input
                type="search"
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                placeholder="검색"
                className="w-28 rounded-lg border border-border-default bg-surface-2 px-2 py-1 text-xs text-fg placeholder:text-fg-subtle focus:border-primary focus:outline-none"
              />
            </div>
            <div className="mt-3 max-h-[560px] space-y-2 overflow-y-auto pr-1">
              {filteredWorkbooks.map((workbook) => {
                const accuracy = accuracyMap.get(workbook.id);
                const selected = selectedWorkbookId === workbook.id;
                return (
                  <article
                    key={workbook.id}
                    className={`rounded-lg border p-3 ${
                      selected
                        ? "border-primary bg-primary/10"
                        : "border-border-default bg-surface-2"
                    }`}
                  >
                    <p className="text-[11px] text-fg-subtle">
                      {workbook.certificationType}
                    </p>
                    <p className="mt-1 text-sm font-medium leading-snug text-fg">
                      {workbook.title}
                    </p>
                    <p className="mt-1 text-[10px] font-medium">
                      <span
                        className={
                          workbook.status === "draft"
                            ? "text-warning"
                            : "text-success"
                        }
                      >
                        {workbook.status === "draft" ? "게시전" : "게시완료"}
                      </span>
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs text-fg-muted">
                      {workbook.summary}
                    </p>
                    <p className="mt-1 text-[10px] text-fg-subtle">
                      작성일 {formatDateTimeSeoul(workbook.createdAt)} / 수정일{" "}
                      {formatDateTimeSeoul(workbook.updatedAt)}
                    </p>
                    <p className="mt-2 text-[11px] text-primary-text">
                      정답률{" "}
                      {accuracy ? `${accuracy.accuracy.toFixed(1)}%` : "-"}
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
                        onClick={() => {
                          setSelectedWorkbookId(workbook.id);
                          setMenuWorkbookId("");
                          resetItemForm();
                          void loadItems(workbook.id);
                        }}
                        className="cursor-pointer rounded border border-border-strong px-2 py-1 text-[11px] text-fg hover:bg-surface-hover"
                      >
                        문제집 선택
                      </button>
                      <button
                        type="button"
                        aria-expanded={menuWorkbookId === workbook.id}
                        onClick={() =>
                          setMenuWorkbookId((current) =>
                            current === workbook.id ? "" : workbook.id,
                          )
                        }
                        className="cursor-pointer rounded border border-border-strong px-2 py-1 text-[11px] text-fg hover:bg-surface-hover"
                      >
                        메뉴
                      </button>
                    </div>
                    {menuWorkbookId === workbook.id ? (
                      <div className="mt-2 flex flex-col gap-1 rounded-lg border border-border-default bg-surface p-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingWorkbookId(workbook.id);
                            setCertificationType(workbook.certificationType);
                            setTitle(workbook.title);
                            setSummary(workbook.summary);
                            setQuestionCount(workbook.questionCount);
                            setMenuWorkbookId("");
                          }}
                          className="cursor-pointer rounded px-2 py-1 text-left text-[11px] text-fg hover:bg-surface-hover"
                        >
                          문제집 정보 수정
                        </button>
                        {workbook.status === "draft" ? (
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmMode("publishWorkbook");
                              setConfirmMessage(
                                `「${workbook.title}」을(를) 게시하면 이용자 홈에 노출됩니다. (문항 수가 목표에 도달한 경우에만 목록에 표시됩니다) 진행할까요?`,
                              );
                              setConfirmWorkbookId(workbook.id);
                              setConfirmItemId("");
                              setConfirmOpen(true);
                              setMenuWorkbookId("");
                            }}
                            className="cursor-pointer rounded px-2 py-1 text-left text-[11px] text-success hover:bg-success/10"
                          >
                            게시
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmMode("unpublishWorkbook");
                              setConfirmMessage(
                                `「${workbook.title}」게시를 취소하면 이용자에게 더 이상 보이지 않습니다. 진행할까요?`,
                              );
                              setConfirmWorkbookId(workbook.id);
                              setConfirmItemId("");
                              setConfirmOpen(true);
                              setMenuWorkbookId("");
                            }}
                            className="cursor-pointer rounded px-2 py-1 text-left text-[11px] text-warning hover:bg-warning/10"
                          >
                            게시 취소
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmMode("deleteWorkbook");
                            setConfirmMessage(
                              `문제집 "${workbook.title}"을(를) 정말 삭제하시겠습니까? 관련 문항도 함께 삭제될 수 있습니다.`,
                            );
                            setConfirmWorkbookId(workbook.id);
                            setConfirmItemId("");
                            setConfirmOpen(true);
                            setMenuWorkbookId("");
                          }}
                          className="cursor-pointer rounded px-2 py-1 text-left text-[11px] text-danger hover:bg-danger/10"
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

          <div className="space-y-4">
            <section className="rounded-lg border border-border-default bg-surface p-4 shadow-card">
              <h3 className="text-base font-semibold text-fg">
                {editingWorkbookId ? "문제집 수정" : "문제집 생성"}
              </h3>
              <p className="mt-1 text-xs text-primary-text">{workbookFormMode}</p>
              <form
                onSubmit={onCreateWorkbook}
                className="mt-3 grid gap-2 md:grid-cols-2"
              >
                <input
                  type="text"
                  value={certificationType}
                  onChange={(e) => setCertificationType(e.target.value)}
                  placeholder="자격증 종류 (예: SAA-C03)"
                  className="rounded-lg border border-border-default bg-surface-2 px-3 py-2 text-sm text-fg placeholder:text-fg-subtle focus:border-primary focus:outline-none"
                  required
                />
                <input
                  type="number"
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  min={1}
                  placeholder="문항 수"
                  className="rounded-lg border border-border-default bg-surface-2 px-3 py-2 text-sm text-fg placeholder:text-fg-subtle focus:border-primary focus:outline-none"
                  required
                />
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="문제집 제목"
                  className="md:col-span-2 rounded-lg border border-border-default bg-surface-2 px-3 py-2 text-sm text-fg placeholder:text-fg-subtle focus:border-primary focus:outline-none"
                  required
                />
                <textarea
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="간단 설명"
                  className="md:col-span-2 min-h-20 rounded-lg border border-border-default bg-surface-2 px-3 py-2 text-sm text-fg placeholder:text-fg-subtle focus:border-primary focus:outline-none"
                  required
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="cursor-pointer rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-fg hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? "저장 중..."
                    : editingWorkbookId
                      ? "문제집 수정 저장"
                      : "문제집 생성"}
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

            <section className="rounded-lg border border-border-default bg-surface p-4 shadow-card">
              <h3 className="text-base font-semibold text-fg">
                문제 관리{" "}
                {selectedWorkbook ? `- ${selectedWorkbook.title}` : ""}
              </h3>
              <p className="mt-1 text-xs text-warning">{itemFormMode}</p>
              {atNewItemLimit ? (
                <p className="mt-2 text-xs text-warning">
                  목표 문항 수({selectedWorkbook?.questionCount}문항)를 모두
                  채웠습니다. 새 문항을 추가하려면 상단에서 목표 문항 수를
                  늘리거나 기존 문항을 삭제하세요.
                </p>
              ) : null}
              {selectedWorkbook ? (
                <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-border-default bg-surface-2 px-3 py-2 text-xs text-fg-muted">
                  <span>선택 문제집: {selectedWorkbook.title}</span>
                  <span className="text-fg-subtle">
                    / 목표 문항 수 {selectedWorkbook.questionCount}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedWorkbookId("");
                      setItems([]);
                      resetItemForm();
                    }}
                    className="cursor-pointer rounded border border-border-strong px-2 py-1 text-[11px] text-fg hover:bg-surface-hover"
                  >
                    선택 해제
                  </button>
                </div>
              ) : null}
              {selectedWorkbookId ? (
                <>
                  {editingItemId ? (
                    <div className="mt-3 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-warning">
                      {questionNumber}번 문제를 수정 중입니다. 저장하거나 수정을 취소하면 새 문제 작성으로 돌아갑니다.
                    </div>
                  ) : (
                    <p className="mt-3 text-[11px] text-fg-subtle">
                      초안은 이 브라우저에 자동 저장됩니다. Ctrl+Enter 또는 Ctrl+S로 저장, 입력란 밖에서는 1–8로 정답을 고릅니다.
                    </p>
                  )}
                  <form
                    id="quiz-item-form"
                    noValidate
                    onSubmit={onSaveItem}
                    className="mt-3 grid gap-2 md:grid-cols-2"
                  >
                    <input
                      type="number"
                      min={1}
                      value={questionNumber}
                      readOnly
                      placeholder="문제 번호(자동)"
                      className="rounded-lg border border-border-default bg-surface px-3 py-2 text-sm text-fg-muted"
                      required
                    />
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
                          usedQuestionCategories.length > 0
                            ? "기존 카테고리 선택 또는 직접 입력"
                            : "카테고리를 직접 입력"
                        }
                        required
                      />
                      <datalist id="question-category-options">
                        {usedQuestionCategories.map((category) => (
                          <option key={category} value={category} />
                        ))}
                      </datalist>
                      <button
                        type="button"
                        onClick={recommendQuestionCategory}
                        disabled={
                          !questionDescription.trim() ||
                          usedQuestionCategories.length === 0 ||
                          recommendingCategory
                        }
                        className="shrink-0 cursor-pointer rounded-lg bg-ai px-3 py-2 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
                        title={
                          !questionDescription.trim()
                            ? "문제 설명을 입력하면 추천할 수 있습니다."
                            : usedQuestionCategories.length > 0
                            ? "기존 문제 임베딩과 비교해 카테고리 Top 3를 추천합니다."
                            : "아직 저장된 카테고리가 없어 직접 입력해야 합니다."
                        }
                      >
                        {recommendingCategory ? "추천 중..." : "AI 추천"}
                      </button>
                      </div>
                      {usedQuestionCategories.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {usedQuestionCategories.map((category) => (
                            <button
                              key={category}
                              type="button"
                              onClick={() => setQuestionCategory(category)}
                              className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                                questionCategory === category
                                  ? "bg-ai text-white"
                                  : "bg-ai-soft text-ai"
                              }`}
                            >
                              {category}
                            </button>
                          ))}
                        </div>
                      ) : null}
                      {fieldErrors.category ? (
                        <p className="text-xs text-danger">{fieldErrors.category}</p>
                      ) : null}
                    </div>
                    {categoryRecommendations.length > 0 ? (
                      <div className="md:col-span-2 rounded-lg border border-ai/40 bg-ai/10 p-3">
                        <p className="text-xs font-medium text-ai">
                          임베딩 유사도 기반 카테고리 Top 3
                        </p>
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
                              <span className="mt-1 block text-[11px] text-fg-muted">
                                점수 {(item.score * 100).toFixed(1)}점 · 유사
                                문제 {item.similarQuestionCount}개
                              </span>
                              <span className="mt-1 block text-[11px] text-fg-subtle">
                                최고 {((item.maxSimilarity ?? 0) * 100).toFixed(1)}% /
                                평균 {((item.averageSimilarity ?? 0) * 100).toFixed(1)}
                                %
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
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <label className="text-xs font-medium text-fg">보기 (정답 선택)</label>
                        <button
                          type="button"
                          onClick={addChoice}
                          disabled={choiceCount >= 8}
                          className="flex items-center gap-1 rounded-lg bg-primary/10 px-2 py-1 text-xs font-medium text-primary-text hover:bg-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                          </svg>
                          보기 추가
                        </button>
                      </div>
                      <div className="space-y-2">
                        {Array.from({ length: choiceCount }, (_, idx) => (
                          <div key={`choice-row-${idx}`} className="flex items-center gap-2">
                            <label
                              className={`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 transition ${
                                answerNumber === String(idx + 1)
                                  ? "border-success bg-success text-white"
                                  : "border-border-strong bg-surface hover:border-primary"
                              }`}
                            >
                              <input
                                type="radio"
                                name="answer-radio"
                                value={idx + 1}
                                checked={answerNumber === String(idx + 1)}
                                onChange={(e) => setAnswerNumber(e.target.value)}
                                className="sr-only"
                              />
                              <span className="text-xs font-semibold">{idx + 1}</span>
                            </label>
                            <input
                              type="text"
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
                            >
                              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </button>
                          </div>
                        ))}
                      </div>
                      <p className="mt-2 text-[11px] text-fg-subtle">
                        번호를 클릭하면 정답으로 선택됩니다. {answerNumber ? `현재 정답: ${answerNumber}번` : "정답을 선택해주세요."}
                      </p>
                      {fieldErrors.choices ? (
                        <p className="text-xs text-danger">{fieldErrors.choices}</p>
                      ) : null}
                      {fieldErrors.answer ? (
                        <p className="text-xs text-danger">{fieldErrors.answer}</p>
                      ) : null}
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
                      {fieldErrors.difficulty ? (
                        <p className="text-xs text-danger">{fieldErrors.difficulty}</p>
                      ) : null}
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
                    <button
                      type="submit"
                      disabled={savingItem || atNewItemLimit}
                      className="cursor-pointer rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-fg hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {savingItem
                        ? "저장 중..."
                        : editingItemId
                          ? "문제 수정 저장"
                          : "문제 생성"}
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
                        const selected = answerNumber === String(idx + 1);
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
                    <p className="mt-2 text-[11px] text-fg-subtle">
                      {questionCategory || "종류 미선택"} · {difficulty || "난이도 미선택"}
                      {hint.trim() ? ` · 힌트: ${hint.trim()}` : ""}
                    </p>
                  </section>

                  <div className="mt-4 max-h-[340px] space-y-2 overflow-y-auto pr-1">
                    {items.map((item) => (
                      <article
                        key={item.id}
                        className="rounded-lg border border-border-default bg-surface-2 px-3 py-3"
                      >
                        <p className="text-sm font-medium text-fg">
                          {item.questionNumber}번. {item.questionDescription}
                        </p>
                        <p className="mt-1 text-xs text-fg-muted">
                          난이도: {item.difficulty} / 종류:{" "}
                          {item.questionCategory} / 정답: {item.answer}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingItemId(item.id);
                              setQuestionNumber(item.questionNumber);
                              setQuestionDescription(item.questionDescription);
                              const nextChoiceCount = Math.max(
                                2,
                                item.choices.length,
                              );
                              setChoiceCount(nextChoiceCount);
                              setChoiceValues(item.choices);
                              const foundIdx = item.choices.findIndex(
                                (choice) => choice === item.answer,
                              );
                              setAnswerNumber(
                                foundIdx >= 0 ? String(foundIdx + 1) : "",
                              );
                              setHint(item.hint ?? "");
                              setDifficulty(item.difficulty);
                              setQuestionCategory(item.questionCategory);
                              setCategoryRecommendations([]);
                            }}
                            className="cursor-pointer rounded border border-border-strong px-2 py-1 text-[11px] text-fg hover:bg-surface-hover"
                          >
                            이 문제 수정
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmMode("deleteItem");
                              setConfirmMessage(
                                `${item.questionNumber}번 문제를 정말 삭제하시겠습니까?`,
                              );
                              setConfirmItemId(item.id);
                              setConfirmWorkbookId("");
                              setConfirmOpen(true);
                            }}
                            className="cursor-pointer rounded bg-danger/20 px-2 py-1 text-[11px] text-danger hover:bg-danger/30"
                          >
                            삭제
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </>
              ) : (
                <p className="mt-3 text-sm text-fg-muted">
                  왼쪽 목록에서 문제집을 선택하면 문제 CRUD를 사용할 수
                  있습니다.
                </p>
              )}
            </section>
          </div>
        </div>

        {confirmOpen ? (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/80 p-4 backdrop-blur-sm"
            role="presentation"
            onClick={(e) => {
              if (e.target === e.currentTarget) setConfirmOpen(false);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="admin-confirm-title"
              className="w-full max-w-md rounded-xl border border-border-default bg-surface p-5 shadow-2xl"
            >
              <h2
                id="admin-confirm-title"
                className="text-lg font-semibold text-fg"
              >
                작업 확인
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-fg-muted">
                {confirmMessage}
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmOpen(false)}
                  className="cursor-pointer rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-fg transition hover:bg-surface-hover"
                >
                  취소
                </button>
                <button
                  type="button"
                  onClick={() => void onConfirmAction()}
                  className="cursor-pointer rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-fg transition hover:bg-primary-hover"
                >
                  확인
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </section>
    </main>
  );
}
