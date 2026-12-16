import type { AuthUser } from "@/lib/auth-client";

export type { AuthUser };

export type Notice = {
  id: string;
  title: string;
  body: string;
  pinned?: boolean;
  createdAt?: string | null;
};

export type Workbook = {
  id: string;
  certificationType: string;
  title: string;
  summary: string;
  questionCount: number;
  status?: "draft" | "published";
  createdAt?: string | null;
  updatedAt?: string | null;
  /** 본문은 저장됐지만 추천 색인은 아직 반영되지 않았다. */
  embeddingPending?: boolean;
};

export type WorkbookBrief = Pick<Workbook, "id" | "title" | "certificationType">;

export type WorkbookAccuracy = {
  workbookId: string;
  title: string;
  accuracy: number;
  attemptCount: number;
};

export type WeakCategory = {
  category: string;
  totalCount: number;
  correctCount: number;
  wrongCount: number;
  wrongRate: number;
};

export type WeaknessComment = {
  comment: string;
  attemptCount: number;
  requiredAttemptCount: number;
  remainingAttemptCount: number;
  ready: boolean;
};

export type LearningStats = {
  overall: {
    totalCount: number;
    correctCount: number;
    accuracy: number | null;
  };
  workbooks: Array<{
    workbookId: string;
    title: string;
    accuracy: number;
    sessionCount: number;
    correctCount: number;
    totalCount: number;
  }>;
};

export type ReviewItem = {
  questionId: string;
  questionNumber: number;
  questionDescription: string;
  choices: string[];
  difficulty: string;
  questionCategory: string;
  selectedAnswer: string | null;
  correctAnswer: string;
  isCorrect: boolean;
  explanation?: string;
};

export type ReviewSession = {
  submittedAt: string;
  accuracy: number;
  correctCount: number;
  totalCount: number;
  items: ReviewItem[];
};

export type WorkbookReview = {
  workbookId: string;
  title: string;
  sessions: ReviewSession[];
};

/** 풀이 중 문항. 정답과 해설은 채점 응답에서만 옵니다. */
export type QuizQuestion = {
  id: string;
  questionNumber: number;
  questionDescription: string;
  choices: string[];
  hint?: string;
  difficulty?: string;
  questionCategory?: string;
  certificationType?: string | null;
  similarity?: number;
  recommendReason?: string;
};

export type QuizMode = "workbook" | "category" | "recommended" | "daily";

export type QuizAnswerInput = {
  questionId: string;
  selected: string | null;
};

export type QuizGradeResult = {
  questionId: string;
  selected: string | null;
  correctAnswer: string;
  isCorrect: boolean;
  explanation: string;
};

export type QuizGradeResponse = {
  total: number;
  correctCount: number;
  results: QuizGradeResult[];
  submissionId?: string | null;
  /** 관리자 제출은 채점만 하고 통계에 넣지 않는다. */
  statsExcluded?: boolean;
};

export type AdminQuestionItem = {
  /** 문항 Mongo `_id`. 수정·삭제와 채점 questionId는 이 값이다. */
  id: string;
  /** 문제집 id. 문항 id가 아니다. */
  questionId?: string;
  questionNumber: number;
  questionDescription: string;
  choices: string[];
  answer: string;
  hint: string;
  difficulty: string;
  questionCategory: string;
  explanation?: string;
  embeddingPending?: boolean;
};

export type CategoryRecommendation = {
  category: string;
  score: number;
};

export type VisitorBreakdown = { human?: number; bot?: number; unknown?: number };

export type AdminOverview = {
  totalUsers: number;
  todayVisitors: number;
  dailySignups: Array<{ date: string; count: number } & VisitorBreakdown>;
  monthlySignups: Array<{ month: string; count: number } & VisitorBreakdown>;
  dailyVisitors: Array<{ date: string; count: number } & VisitorBreakdown>;
  monthlyVisitors: Array<{ month: string; count: number } & VisitorBreakdown>;
};

export type UserProfile = AuthUser;

export type EmailCodeResponse = {
  message?: string;
  devCode?: string;
};

export type EmailVerifyResponse = {
  verified?: boolean;
  message?: string;
};
