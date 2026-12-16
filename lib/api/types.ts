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
  regenerationLimited?: boolean;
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
  selectedAnswer: string | string[] | null;
  correctAnswer: string | string[];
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
  /** 고를 정답 개수. 없거나 1이면 하나만 고릅니다. */
  answerCount?: number;
  reviewIntervalDays?: number;
};

export type QuizMode = "workbook" | "category" | "recommended" | "daily" | "review" | "exam";

export type QuizAnswerInput = {
  questionId: string;
  selected: string | string[] | null;
};

export type QuizGradeResult = {
  questionId: string;
  selected: string | string[] | null;
  correctAnswer: string | string[];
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
  answer: string | string[];
  hint: string;
  difficulty: string;
  questionCategory: string;
  explanation?: string;
  embeddingPending?: boolean;
  stats?: {
    attemptCount: number;
    correctCount: number;
    accuracy: number | null;
    topWrongChoice: string | string[] | null;
    openReportCount: number;
  };
};

export type ExamQuestion = QuizQuestion;

export type ExamSummary = {
  id: string;
  certificationType: string;
  status: "in_progress" | "submitted";
  requestedCount: number;
  questionCount: number;
  durationMinutes: number;
  startedAt: string;
  deadlineAt: string;
  submittedAt: string | null;
  timedOut: boolean;
  correctCount: number | null;
  totalCount: number;
  scaledScore: number | null;
};

export type DomainScore = {
  category: string;
  total: number;
  correctCount: number;
  accuracy: number;
};

export type ExamDetail = ExamSummary & {
  questions?: ExamQuestion[];
  scoringNote?: string;
  scaledScoreMax?: number;
  domainScores?: DomainScore[];
  results?: QuizGradeResult[];
  statsExcluded?: boolean;
  accuracy?: number;
};

export type ExamSubmitResponse = {
  id: string;
  total: number;
  correctCount: number;
  accuracy: number;
  scaledScore: number;
  scaledScoreMax: number;
  scoringNote: string;
  timedOut: boolean;
  domainScores: DomainScore[];
  results: QuizGradeResult[];
  statsExcluded?: boolean;
};

export type QuestionReportReason = "wrong_answer" | "wrong_choices" | "wrong_explanation" | "typo" | "other";

export type QuestionReportStatus = "open" | "fixed" | "dismissed";

export type QuestionReport = {
  id: number;
  userId?: number;
  questionId: string;
  reportDate?: string;
  reason: QuestionReportReason;
  body: string;
  selectedAnswer?: string | string[] | null;
  status: QuestionReportStatus;
  kind?: string;
  adminMemo?: string | null;
  createdAt?: string;
};

export type EmbeddingReindexResult = {
  attempted: number;
  indexed: number;
  embeddingPending: number;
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
