import { api } from "@/lib/api-client";
import { toQuizQuestions } from "@/lib/quiz-question";
import type {
  Notice,
  QuizAnswerInput,
  QuizGradeResponse,
  Workbook,
  WorkbookAccuracy,
} from "./types";

export const publicApi = {
  getNotices() {
    return api.get<Notice[]>("/public/notices").then((r) => r.data);
  },

  getWorkbooks() {
    return api.get<Workbook[]>("/public/workbooks").then((r) => r.data);
  },

  getWorkbookAccuracy() {
    return api.get<WorkbookAccuracy[]>("/public/workbooks/accuracy").then((r) => r.data);
  },

  getWorkbookItems(workbookId: string) {
    return api
      .get(`/public/workbooks/${workbookId}/items`)
      .then((r) => toQuizQuestions(r.data));
  },

  getQuestionsByCategory(category: string, limit = 20) {
    return api
      .get(
        `/public/questions/by-category?category=${encodeURIComponent(category)}&limit=${limit}`,
      )
      .then((r) => toQuizQuestions(r.data));
  },

  gradeQuiz(answers: QuizAnswerInput[]) {
    return api
      .post<QuizGradeResponse>("/public/quiz/grade", { answers })
      .then((r) => r.data);
  },

  trackVisit(body: {
    clientKey: string;
    eventType: string;
    isLoggedIn: boolean;
  }) {
    return api.post<void>("/public/track-visit", body);
  },
};

async function fetchJsonArray<T>(url: string): Promise<T[]> {
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return [];
    const data = (await res.json()) as unknown;
    return Array.isArray(data) ? (data as T[]) : [];
  } catch {
    return [];
  }
}

/** SSR용 — axios 인터셉터 없이 공지 목록 조회 */
export async function fetchNoticesForServer(baseUrl: string): Promise<Notice[]> {
  if (process.env.NEXT_PUBLIC_MOCK_API === "true") {
    const { getMockNotices } = await import("@/lib/mock/handle");
    return getMockNotices();
  }
  if (!baseUrl) return [];
  return fetchJsonArray<Notice>(`${baseUrl}/public/notices`);
}

export async function fetchWorkbooksForServer(baseUrl: string): Promise<Workbook[]> {
  if (process.env.NEXT_PUBLIC_MOCK_API === "true") {
    const { getMockPublicWorkbooks } = await import("@/lib/mock/handle");
    return getMockPublicWorkbooks();
  }
  if (!baseUrl) return [];
  return fetchJsonArray<Workbook>(`${baseUrl}/public/workbooks`);
}

export async function fetchWorkbookAccuracyForServer(
  baseUrl: string,
): Promise<WorkbookAccuracy[]> {
  if (process.env.NEXT_PUBLIC_MOCK_API === "true") {
    const { getMockWorkbookAccuracy } = await import("@/lib/mock/handle");
    return getMockWorkbookAccuracy();
  }
  if (!baseUrl) return [];
  return fetchJsonArray<WorkbookAccuracy>(`${baseUrl}/public/workbooks/accuracy`);
}
