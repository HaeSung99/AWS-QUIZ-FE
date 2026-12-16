import { api } from "@/lib/api-client";
import { loadError, loadOk, type LoadResult } from "@/lib/load-result";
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

async function fetchJsonArray<T>(url: string, label: string): Promise<LoadResult<T[]>> {
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return loadError(`${label} 조회에 실패했습니다. (${res.status})`);
    const data = (await res.json()) as unknown;
    if (!Array.isArray(data)) return loadError(`${label} 응답 형식이 올바르지 않습니다.`);
    return loadOk(data as T[]);
  } catch {
    return loadError(`${label} 서버에 연결하지 못했습니다.`);
  }
}

/** SSR용 — axios 인터셉터 없이 공지 목록 조회. 실패를 빈 목록으로 바꾸지 않습니다. */
export async function fetchNoticesForServer(baseUrl: string): Promise<LoadResult<Notice[]>> {
  if (process.env.NEXT_PUBLIC_MOCK_API === "true") {
    const { getMockNotices } = await import("@/lib/mock/handle");
    return loadOk(getMockNotices());
  }
  if (!baseUrl) return loadError("API 주소가 설정되지 않았습니다.");
  return fetchJsonArray<Notice>(`${baseUrl}/public/notices`, "공지");
}

export async function fetchWorkbooksForServer(baseUrl: string): Promise<LoadResult<Workbook[]>> {
  if (process.env.NEXT_PUBLIC_MOCK_API === "true") {
    const { getMockPublicWorkbooks } = await import("@/lib/mock/handle");
    return loadOk(getMockPublicWorkbooks());
  }
  if (!baseUrl) return loadError("API 주소가 설정되지 않았습니다.");
  return fetchJsonArray<Workbook>(`${baseUrl}/public/workbooks`, "문제집");
}

export async function fetchWorkbookAccuracyForServer(
  baseUrl: string,
): Promise<LoadResult<WorkbookAccuracy[]>> {
  if (process.env.NEXT_PUBLIC_MOCK_API === "true") {
    const { getMockWorkbookAccuracy } = await import("@/lib/mock/handle");
    return loadOk(getMockWorkbookAccuracy());
  }
  if (!baseUrl) return loadError("API 주소가 설정되지 않았습니다.");
  return fetchJsonArray<WorkbookAccuracy>(`${baseUrl}/public/workbooks/accuracy`, "정답률");
}
