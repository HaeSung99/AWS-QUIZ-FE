export type QuizProgress = {
  answers: Record<string, string>;
  currentIndex: number;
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
}): string {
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
    const answers: Record<string, string> = {};
    if (parsed.answers && typeof parsed.answers === "object") {
      for (const [id, value] of Object.entries(parsed.answers)) {
        if (typeof value === "string" && value) answers[id] = value;
      }
    }
    const currentIndex =
      typeof parsed.currentIndex === "number" && parsed.currentIndex >= 0
        ? Math.floor(parsed.currentIndex)
        : 0;
    return { answers, currentIndex };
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
    }),
  );
}

export function clearQuizProgress(storage: ProgressStorage, key: string): void {
  storage.removeItem(key);
}
