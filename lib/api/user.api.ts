import { api } from "@/lib/api-client";
import { toQuizQuestions } from "@/lib/quiz-question";
import type {
  LearningStats,
  QuizAnswerInput,
  QuizGradeResponse,
  QuizMode,
  WeakCategory,
  WeaknessComment,
  WorkbookReview,
} from "./types";

export const userApi = {
  getLearningStats() {
    return api.get<LearningStats>("/auth/me/learning-stats").then((r) => r.data);
  },

  getWeakCategories() {
    return api.get<WeakCategory[]>("/auth/me/weak-categories").then((r) => r.data);
  },

  getGlobalWeakCategories() {
    return api.get<WeakCategory[]>("/auth/weak-categories/global").then((r) => r.data);
  },

  getWeaknessComment() {
    return api.get<WeaknessComment>("/auth/me/weakness-comment").then((r) => r.data);
  },

  getDailyQuestions(limit = 5) {
    return api
      .get(`/auth/me/daily-questions?limit=${limit}`)
      .then((r) => toQuizQuestions(r.data));
  },

  getRecommendedQuestions(limit = 20) {
    return api
      .get(`/auth/me/recommended-questions?limit=${limit}`)
      .then((r) => toQuizQuestions(r.data));
  },

  recordWorkbookAttempt(body: {
    workbookId?: string;
    mode?: QuizMode;
    answers: QuizAnswerInput[];
  }) {
    return api
      .post<QuizGradeResponse>("/auth/me/workbook-attempts", body)
      .then((r) => r.data);
  },

  markWorkbookSolved(workbookId: string) {
    return api
      .post<{ solvedWorkbookIds: string[] }>(
        `/auth/me/solved-workbooks/${workbookId}`,
        {},
      )
      .then((r) => r.data);
  },

  getWorkbookReview(workbookId: string) {
    return api
      .get<WorkbookReview>(
        `/auth/me/workbooks/${encodeURIComponent(workbookId)}/review`,
      )
      .then((r) => r.data);
  },
};
