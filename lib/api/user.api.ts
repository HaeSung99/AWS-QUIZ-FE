import { api } from "@/lib/api-client";
import { toQuizQuestions } from "@/lib/quiz-question";
import type {
  LearningStats,
  QuizAnswerInput,
  QuizGradeResponse,
  QuizMode,
  QuestionReport,
  QuestionReportReason,
  WeakCategory,
  WeaknessComment,
  WorkbookReview,
  ExamDetail,
  ExamSubmitResponse,
  ExamSummary,
} from "./types";
import type { ReviewSummary } from "@/lib/review-schedule";
import type { StudyCalendarMonth } from "@/lib/study-calendar";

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

  getStudyCalendar(month: string) {
    return api
      .get<StudyCalendarMonth>(`/auth/me/study-calendar?month=${encodeURIComponent(month)}`)
      .then((r) => r.data);
  },

  getReviewSummary() {
    return api.get<ReviewSummary>("/auth/me/reviews/summary").then((r) => r.data);
  },

  getDueReviews(limit = 20) {
    return api
      .get(`/auth/me/reviews/due?limit=${limit}`)
      .then((r) => toQuizQuestions(r.data));
  },

  startExam(certificationType: string) {
    return api
      .post<ExamDetail>("/auth/me/exams", { certificationType })
      .then((r) => r.data);
  },

  listExams() {
    return api.get<ExamSummary[]>("/auth/me/exams").then((r) => r.data);
  },

  getExam(examId: string) {
    return api.get<ExamDetail>(`/auth/me/exams/${examId}`).then((r) => r.data);
  },

  submitExam(examId: string, answers: QuizAnswerInput[]) {
    return api
      .post<ExamSubmitResponse>(`/auth/me/exams/${examId}/submit`, { answers })
      .then((r) => r.data);
  },

  reportQuestion(body: {
    questionId: string;
    reason: QuestionReportReason;
    body: string;
    selected?: string | string[] | null;
  }) {
    return api.post<QuestionReport>("/auth/me/question-reports", body).then((r) => r.data);
  },

  getWorkbookReview(workbookId: string) {
    return api
      .get<WorkbookReview>(
        `/auth/me/workbooks/${encodeURIComponent(workbookId)}/review`,
      )
      .then((r) => r.data);
  },
};
