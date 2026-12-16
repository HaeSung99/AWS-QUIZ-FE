import { answerList, type StoredAnswer } from "./answer-value.ts";

export type QuizProgress = {
  answers: Record<string, StoredAnswer>;
  currentIndex: number;
  flagged?: string[];
};

type ProgressStorage = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
};

export function quizProgressKey(input: {
  workbookId?: string;
  category?: string;
  isRecommended?: boolean;
  isDaily?: boolean;
  isReview?: boolean;
  examId?: string;
}): string {
  if (input.examId) return `aws-quiz-progress:exam:${input.examId}`;
  if (input.isReview) return "aws-quiz-progress:review";
  if (input.isDaily) return "aws-quiz-progress:daily";
  if (input.isRecommended) return "aws-quiz-progress:recommended";
  if (input.workbookId) return `aws-quiz-progress:workbook:${input.workbookId}`;
  if (input.category) return `aws-quiz-progress:category:${input.category}`;
  return "aws-quiz-progress:none";
}

export function readQuizProgress(storage: ProgressStorage, key: string): QuizProgress | null {
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<QuizProgress>;
    const answers: Record<string, StoredAnswer> = {};
    if (parsed.answers && typeof parsed.answers === "object") {
      for (const [id, value] of Object.entries(parsed.answers)) {
        const list = answerList(value as StoredAnswer);
        if (list.length === 1) answers[id] = list[0];
        else if (list.length > 1) answers[id] = list;
      }
    }
    const currentIndex =
      typeof parsed.currentIndex === "number" && parsed.currentIndex >= 0
        ? Math.floor(parsed.currentIndex)
        : 0;
    const flagged = Array.isArray(parsed.flagged)
      ? parsed.flagged.filter((id): id is string => typeof id === "string" && id.length > 0)
      : [];
    return { answers, currentIndex, flagged };
  } catch {
    return null;
  }
}

export function writeQuizProgress(storage: ProgressStorage, key: string, progress: QuizProgress): void {
  storage.setItem(
    key,
    JSON.stringify({
      answers: progress.answers,
      currentIndex: progress.currentIndex,
      flagged: progress.flagged ?? [],
    }),
  );
}

export function clearQuizProgress(storage: ProgressStorage, key: string): void {
  storage.removeItem(key);
}
