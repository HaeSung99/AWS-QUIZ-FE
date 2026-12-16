import { api } from "@/lib/api-client";
import { isMockApiEnabled } from "@/lib/mock/enabled";
import type { Notice, QuizQuestion, Workbook, WorkbookAccuracy } from "./types";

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
      .get<QuizQuestion[]>(`/public/workbooks/${workbookId}/items`)
      .then((r) => r.data);
  },

  getQuestionsByCategory(category: string, limit = 20) {
    return api
      .get<QuizQuestion[]>(
        `/public/questions/by-category?category=${encodeURIComponent(category)}&limit=${limit}`,
      )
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

/** SSR용 — axios 인터셉터 없이 공지 목록 조회 */
export async function fetchNoticesForServer(baseUrl: string): Promise<Notice[]> {
  if (isMockApiEnabled()) {
    return [
      {
        id: "n1",
        title: "12월 모의고사 오픈",
        body: "SAA-C03 핵심 시나리오 20제가 게시되었습니다. 약점 유형은 마이페이지에서 확인할 수 있습니다.",
        pinned: true,
        createdAt: "2026-12-01T01:00:00.000Z",
      },
      {
        id: "n2",
        title: "점검 안내",
        body: "매주 화요일 02:00–02:30 통계 집계가 잠시 지연될 수 있습니다.",
        pinned: false,
        createdAt: "2026-11-20T01:00:00.000Z",
      },
    ];
  }
  try {
    const res = await fetch(`${baseUrl}/public/notices`, { cache: "no-store" });
    if (!res.ok) return [];
    const data = (await res.json()) as unknown;
    return Array.isArray(data) ? (data as Notice[]) : [];
  } catch {
    return [];
  }
}
