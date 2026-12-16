import type { AxiosResponse, InternalAxiosRequestConfig } from "axios";
import Axios from "axios";

type Notice = {
  id: string;
  title: string;
  body: string;
  pinned?: boolean;
  createdAt?: string;
};

type Workbook = {
  id: string;
  certificationType: string;
  title: string;
  summary: string;
  questionCount: number;
  status: "draft" | "published";
  createdAt: string;
  updatedAt: string;
};

type Item = {
  id: string;
  questionNumber: number;
  questionDescription: string;
  choices: string[];
  answer: string;
  hint: string;
  difficulty: string;
  questionCategory: string;
  certificationType?: string;
  explanation?: string;
};

const now = "2026-12-01T09:00:00.000Z";

const user: {
  id: number;
  email: string;
  name: string;
  role: "admin" | "user";
  targetCertificationType: string | null;
  solvedWorkbookIds: string[];
} = {
  id: 1,
  email: "haesung@awsquiz.kr",
  name: "해성",
  role: "admin",
  targetCertificationType: "SAA-C03",
  solvedWorkbookIds: ["wb-saa-1"],
};

let loginFailures = 0;
const LOGIN_FAILURE_MESSAGE = "이메일 또는 비밀번호가 올바르지 않습니다.";
const LOGIN_LIMIT_MESSAGE = "로그인 시도가 너무 많습니다. 15분 후 다시 시도해 주세요.";

let notices: Notice[] = [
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

let workbooks: Workbook[] = [
  {
    id: "wb-saa-1",
    certificationType: "SAA-C03",
    title: "SAA-C03 핵심 시나리오",
    summary: "복원력·비용·보안 트레이드오프를 한국어 시나리오로 연습합니다.",
    questionCount: 20,
    status: "published",
    createdAt: "2026-11-02T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
  },
  {
    id: "wb-clf-1",
    certificationType: "CLF-C02",
    title: "CLF-C02 기초 개념",
    summary: "공유 책임 모델, 요금, 글로벌 인프라를 짧게 정리한 입문 세트입니다.",
    questionCount: 15,
    status: "draft",
    createdAt: "2026-11-18T00:00:00.000Z",
    updatedAt: "2026-11-28T00:00:00.000Z",
  },
  {
    id: "wb-net-1",
    certificationType: "SAA-C03",
    title: "네트워크 집중 10제",
    summary: "VPC, 피어링, PrivateLink, 라우팅 선택 기준만 모았습니다.",
    questionCount: 10,
    status: "published",
    createdAt: "2026-10-12T00:00:00.000Z",
    updatedAt: "2026-11-15T00:00:00.000Z",
  },
];

const items: Record<string, Item[]> = {
  "wb-saa-1": [
    q(
      "q1",
      1,
      "주문 서비스가 단일 AZ 장애에도 주문을 받아야 합니다. 가장 적절한 구성은?",
      [
        "EC2 1대를 퍼블릭 서브넷에 두고 EIP를 붙인다",
        "두 AZ의 프라이빗 서브넷에 ALB와 Auto Scaling 그룹을 둔다",
        "한 AZ에만 RDS를 두고 읽기 부하를 캐시로 흡수한다",
        "S3 정적 웹사이트로 API를 호스팅한다",
      ],
      1,
      "로드 밸런서와 다중 AZ를 함께 보세요.",
      "중",
      "고가용성",
    ),
    q(
      "q2",
      2,
      "거의 접근하지 않는 감사 로그를 가장 저렴하게 오래 보관하려면?",
      [
        "S3 Standard",
        "S3 Intelligent-Tiering만 강제",
        "S3 Glacier Deep Archive",
        "EBS gp3 스냅샷을 매일 생성",
      ],
      2,
      "검색 빈도가 연 1회 미만입니다.",
      "하",
      "스토리지",
    ),
    q(
      "q3",
      3,
      "프라이빗 서브넷의 앱이 인터넷 없이 S3에 접근해야 합니다.",
      [
        "NAT Gateway",
        "VPC Gateway Endpoint for S3",
        "Internet Gateway만 연결",
        "ClassicLink",
      ],
      1,
      "S3용 게이트웨이 엔드포인트는 NAT 비용이 없습니다.",
      "중",
      "네트워크",
    ),
    q(
      "q4",
      4,
      "운영 DB 자격 증명을 코드에 넣지 않고 교체까지 자동화하려면?",
      [
        "AMI에 환경 변수를 굽는다",
        "Secrets Manager 로테이션",
        "퍼블릭 S3 버킷의 txt 파일",
        "CloudTrail 로그에 비밀번호를 기록",
      ],
      1,
      "비밀 저장과 주기적 교체가 핵심입니다.",
      "상",
      "보안",
    ),
    q(
      "q5",
      5,
      "갑작스런 읽기 트래픽에 DynamoDB가 쓰로틀됩니다. 먼저 고려할 방법은?",
      [
        "테이블을 매시간 삭제 후 재생성",
        "DAX 또는 온디맨드 용량",
        "모든 항목을 S3 Select로 이전",
        "EC2 인스턴스 타입만 상향",
      ],
      1,
      "캐시와 용량 모드를 구분하세요.",
      "상",
      "데이터베이스",
    ),
  ],
  "wb-clf-1": [
    q(
      "c1",
      1,
      "클라우드에서 물리적 데이터센터 보안은 누가 책임집니까?",
      ["고객", "AWS", "리셀러", "감사인만"],
      1,
      "공유 책임 모델의 아래층을 떠올리세요.",
      "하",
      "클라우드 개념",
    ),
  ],
  "wb-net-1": [],
};

function q(
  id: string,
  questionNumber: number,
  questionDescription: string,
  choices: string[],
  answerIndex: number,
  hint: string,
  difficulty: string,
  questionCategory: string,
): Item {
  return {
    id,
    questionNumber,
    questionDescription,
    choices,
    answer: choices[answerIndex] ?? choices[0],
    hint,
    difficulty,
    questionCategory,
  };
}

function dailySeries(days: number, base: number) {
  const rows = [];
  const start = new Date("2026-11-15T00:00:00.000Z");
  for (let i = 0; i < days; i += 1) {
    const d = new Date(start);
    d.setUTCDate(start.getUTCDate() + i);
    const count = base + ((i * 3) % 11);
    rows.push({
      date: d.toISOString().slice(0, 10),
      count,
      human: Math.round(count * 0.72),
      bot: Math.round(count * 0.2),
      unknown: count - Math.round(count * 0.72) - Math.round(count * 0.2),
    });
  }
  return rows;
}

function monthly(prefix: number) {
  return ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"].map(
    (month, i) => {
      const count = prefix + i * 4;
      return {
        month,
        count,
        human: Math.round(count * 0.8),
        bot: Math.round(count * 0.15),
        unknown: count - Math.round(count * 0.8) - Math.round(count * 0.15),
      };
    },
  );
}

function pathOf(url?: string) {
  if (!url) return "/";
  const raw = url.startsWith("http") ? new URL(url).pathname : url;
  return raw.split("?")[0];
}

function queryOf(url?: string) {
  if (!url || !url.includes("?")) return new URLSearchParams();
  return new URLSearchParams(url.slice(url.indexOf("?") + 1));
}

function readBody(data: unknown): Record<string, unknown> {
  if (typeof data === "string") {
    try {
      return JSON.parse(data) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  if (data && typeof data === "object") return data as Record<string, unknown>;
  return {};
}

function categories() {
  const set = new Set<string>();
  for (const list of Object.values(items)) {
    for (const item of list) set.add(item.questionCategory);
  }
  return [...set];
}

function publicWorkbooks() {
  return workbooks.filter((w) => w.status === "published");
}

function toPublicQuiz(item: Item, workbookId: string, certificationType: string | null) {
  return {
    id: item.id,
    questionId: workbookId,
    questionNumber: item.questionNumber,
    questionDescription: item.questionDescription,
    choices: item.choices,
    hint: item.hint,
    difficulty: item.difficulty,
    questionCategory: item.questionCategory,
    certificationType,
  };
}

function toAdminItem(item: Item, workbookId: string) {
  return {
    id: item.id,
    questionId: workbookId,
    questionNumber: item.questionNumber,
    questionDescription: item.questionDescription,
    choices: item.choices,
    answer: item.answer,
    hint: item.hint,
    difficulty: item.difficulty,
    questionCategory: item.questionCategory,
    explanation: item.explanation ?? "",
  };
}

function hasLegacyGradeFields(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  return "isCorrect" in row || "correctAnswer" in row || "correctCount" in row;
}

function findItem(questionId: string): Item | undefined {
  for (const list of Object.values(items)) {
    const found = list.find((item) => item.id === questionId);
    if (found) return found;
  }
  return undefined;
}

function gradeRequest(body: Record<string, unknown>): { status: number; data: unknown } {
  if (hasLegacyGradeFields(body)) {
    return { status: 400, data: { message: "isCorrect, correctAnswer, correctCount는 보낼 수 없습니다." } };
  }
  const answers = Array.isArray(body.answers) ? body.answers : [];
  if (answers.length === 0) {
    return { status: 400, data: { message: "채점할 문항이 없습니다." } };
  }
  if (answers.some((entry) => hasLegacyGradeFields(entry))) {
    return { status: 400, data: { message: "isCorrect, correctAnswer, correctCount는 보낼 수 없습니다." } };
  }
  for (const entry of answers) {
    const row = entry && typeof entry === "object" ? (entry as Record<string, unknown>) : {};
    const questionId = String(row.questionId ?? "");
    if (workbooks.some((workbook) => workbook.id === questionId)) {
      return { status: 400, data: { message: "문항 id가 올바르지 않습니다." } };
    }
    if (!findItem(questionId)) {
      return { status: 400, data: { message: "문항을 찾을 수 없습니다." } };
    }
  }
  const graded = gradeAnswers(answers);
  return { status: 200, data: graded };
}

function gradeAnswers(raw: unknown) {
  const answers = Array.isArray(raw) ? raw : [];
  const results = answers.map((entry) => {
    const row = entry && typeof entry === "object" ? (entry as Record<string, unknown>) : {};
    const questionId = String(row.questionId ?? "");
    const selected =
      row.selected == null || row.selected === "" ? null : String(row.selected);
    const item = findItem(questionId);
    const correctAnswer = item?.answer ?? "";
    const isCorrect = selected !== null && selected === correctAnswer;
    return {
      questionId,
      selected,
      correctAnswer,
      isCorrect,
      explanation: item
        ? `${item.questionCategory} · ${item.hint}`
        : "문항을 찾지 못했습니다.",
    };
  });
  return {
    total: results.length,
    correctCount: results.filter((row) => row.isCorrect).length,
    results,
  };
}

export function getMockNotices() {
  return notices;
}

export function getMockPublicWorkbooks() {
  return publicWorkbooks();
}

export function getMockWorkbookAccuracy() {
  return [
    { workbookId: "wb-saa-1", title: "SAA-C03 핵심 시나리오", accuracy: 72.4, attemptCount: 38 },
    { workbookId: "wb-net-1", title: "네트워크 집중 10제", accuracy: 64.1, attemptCount: 12 },
  ];
}

export function createMockAdapter() {
  return async function mockAdapter(
    config: InternalAxiosRequestConfig,
  ): Promise<AxiosResponse> {
    const method = (config.method ?? "get").toLowerCase();
    const path = pathOf(config.url);
    const body = readBody(config.data);
    const result = route(method, path, body, queryOf(config.url));
    const response = {
      data: result.data,
      status: result.status,
      statusText: result.status >= 400 ? "Error" : "OK",
      headers: {},
      config,
    };
    if (result.status >= 400) {
      throw new Axios.AxiosError(
        "mock error",
        String(result.status),
        config,
        null,
        response,
      );
    }
    return response;
  };
}

function route(
  method: string,
  path: string,
  body: Record<string, unknown>,
  query: URLSearchParams,
): { status: number; data: unknown } {
  if (method === "get" && path === "/auth/me") {
    return { status: 200, data: { user } };
  }
  if (method === "post" && path === "/auth/login") {
    if (loginFailures >= 10) {
      return { status: 429, data: { message: LOGIN_LIMIT_MESSAGE } };
    }
    if (String(body.password ?? "") !== "password123") {
      loginFailures += 1;
      return { status: 401, data: { message: LOGIN_FAILURE_MESSAGE } };
    }
    loginFailures = 0;
    user.role = "admin";
    return {
      status: 200,
      data: { accessToken: "mock-access", refreshToken: "mock-refresh", user },
    };
  }
  if (method === "post" && path === "/auth/signup") {
    user.name = String(body.name ?? user.name);
    user.email = String(body.email ?? user.email);
    user.role = "user";
    user.targetCertificationType = (body.targetCertificationType as string | null) ?? null;
    return {
      status: 200,
      data: { accessToken: "mock-access", refreshToken: "mock-refresh", user },
    };
  }
  if (method === "post" && path === "/auth/logout") {
    return { status: 200, data: {} };
  }
  if (method === "post" && (path === "/auth/email/send-code" || path === "/auth/password/send-reset-code")) {
    return { status: 200, data: { message: "인증코드 발송 완료", devCode: "123456" } };
  }
  if (method === "post" && (path === "/auth/email/verify" || path === "/auth/password/verify-reset-code")) {
    if (String(body.code ?? "") !== "123456") {
      return { status: 400, data: { message: "인증코드가 올바르지 않습니다." } };
    }
    return { status: 200, data: { verified: true, message: "인증 완료" } };
  }
  if (method === "post" && path === "/auth/password/reset") {
    return { status: 200, data: { message: "비밀번호를 재설정했습니다." } };
  }
  if (method === "patch" && path === "/auth/me/password") {
    return { status: 200, data: {} };
  }
  if (method === "post" && path === "/auth/refresh") {
    return {
      status: 200,
      data: { accessToken: "mock-access", refreshToken: "mock-refresh", user },
    };
  }
  if (method === "get" && path === "/public/notices") {
    return { status: 200, data: notices };
  }
  if (method === "get" && path === "/public/workbooks") {
    return { status: 200, data: publicWorkbooks() };
  }
  if (method === "get" && path === "/public/workbooks/accuracy") {
    return {
      status: 200,
      data: [
        { workbookId: "wb-saa-1", title: "SAA-C03 핵심 시나리오", accuracy: 72.4, attemptCount: 38 },
        { workbookId: "wb-net-1", title: "네트워크 집중 10제", accuracy: 64.1, attemptCount: 12 },
      ],
    };
  }
  if (method === "get" && path === "/auth/me/learning-stats") {
    return {
      status: 200,
      data: {
        overall: { totalCount: 46, correctCount: 33, accuracy: 71.7 },
        workbooks: [
          {
            workbookId: "wb-saa-1",
            title: "SAA-C03 핵심 시나리오",
            accuracy: 80,
            sessionCount: 2,
            correctCount: 4,
            totalCount: 5,
          },
        ],
      },
    };
  }
  if (method === "get" && path === "/auth/me/weak-categories") {
    return {
      status: 200,
      data: [
        { category: "네트워크", totalCount: 12, correctCount: 5, wrongCount: 7, wrongRate: 58.3 },
        { category: "보안", totalCount: 9, correctCount: 4, wrongCount: 5, wrongRate: 55.6 },
        { category: "데이터베이스", totalCount: 8, correctCount: 5, wrongCount: 3, wrongRate: 37.5 },
      ],
    };
  }
  if (method === "get" && path === "/auth/weak-categories/global") {
    return {
      status: 200,
      data: [
        { category: "네트워크", totalCount: 240, correctCount: 110, wrongCount: 130, wrongRate: 54.2 },
        { category: "스토리지", totalCount: 180, correctCount: 100, wrongCount: 80, wrongRate: 44.4 },
      ],
    };
  }
  if (method === "get" && path === "/auth/me/weakness-comment") {
    return {
      status: 200,
      data: {
        comment: "네트워크 문항에서 엔드포인트와 NAT 비용을 자주 혼동하고 있습니다. VPC 엔드포인트 문제부터 다시 풀어 보세요.",
        attemptCount: 18,
        requiredAttemptCount: 10,
        remainingAttemptCount: 0,
        ready: true,
      },
    };
  }
  if (method === "get" && (path === "/auth/me/daily-questions" || path === "/auth/me/recommended-questions")) {
    const wb = workbooks.find((w) => w.id === "wb-saa-1");
    const limit = Number(query.get("limit") ?? (path.endsWith("daily-questions") ? 5 : 20));
    const list = (items["wb-saa-1"] ?? []).slice(0, Number.isFinite(limit) ? limit : 20);
    return {
      status: 200,
      data: list.map((item) => ({
        ...toPublicQuiz(item, "wb-saa-1", wb?.certificationType ?? null),
        recommendReason: path.endsWith("recommended-questions") ? "최근 오답 유형과 비슷합니다." : undefined,
        similarity: path.endsWith("recommended-questions") ? 0.82 : undefined,
      })),
    };
  }
  if (method === "post" && path === "/auth/me/workbook-attempts") {
    const graded = gradeRequest(body);
    if (graded.status !== 200) return graded;
    const data = graded.data as Record<string, unknown>;
    if (user.role === "admin") {
      return { status: 200, data: { ...data, submissionId: null, statsExcluded: true } };
    }
    return { status: 200, data: { ...data, submissionId: `sub-${Date.now()}` } };
  }
  if (method === "post" && path === "/public/quiz/grade") {
    return gradeRequest(body);
  }
  if (method === "post" && path === "/public/track-visit") {
    return { status: 200, data: {} };
  }
  if (method === "patch" && path === "/auth/me/target-certification") {
    user.targetCertificationType = (body.targetCertificationType as string | null) ?? null;
    return { status: 200, data: { user } };
  }

  const review = path.match(/^\/auth\/me\/workbooks\/([^/]+)\/review$/);
  if (method === "get" && review) {
    const workbookId = decodeURIComponent(review[1]);
    const list = items[workbookId] ?? [];
    return {
      status: 200,
      data: {
        workbookId,
        title: workbooks.find((w) => w.id === workbookId)?.title ?? workbookId,
        sessions: [
          {
            submittedAt: now,
            accuracy: 80,
            correctCount: Math.max(1, list.length - 1),
            totalCount: list.length || 1,
            items: list.map((item, index) => ({
              questionId: item.id,
              questionNumber: item.questionNumber,
              questionDescription: item.questionDescription,
              choices: item.choices,
              difficulty: item.difficulty,
              questionCategory: item.questionCategory,
              selectedAnswer: index === 0 ? item.choices[0] : item.answer,
              correctAnswer: item.answer,
              isCorrect: index !== 0,
              explanation: `${item.questionCategory} · ${item.hint}`,
            })),
          },
        ],
      },
    };
  }

  const solved = path.match(/^\/auth\/me\/solved-workbooks\/([^/]+)$/);
  if (method === "post" && solved) {
    const id = decodeURIComponent(solved[1]);
    if (!user.solvedWorkbookIds.includes(id)) user.solvedWorkbookIds.push(id);
    return { status: 200, data: { solvedWorkbookIds: user.solvedWorkbookIds } };
  }

  const publicItems = path.match(/^\/public\/workbooks\/([^/]+)\/items$/);
  if (method === "get" && publicItems) {
    const workbookId = publicItems[1];
    const wb = workbooks.find((w) => w.id === workbookId);
    return {
      status: 200,
      data: (items[workbookId] ?? []).map((item) =>
        toPublicQuiz(item, workbookId, wb?.certificationType ?? null),
      ),
    };
  }
  if (method === "get" && path === "/public/questions/by-category") {
    const category = query.get("category") ?? "";
    const found = Object.entries(items).flatMap(([workbookId, list]) => {
      const cert = workbooks.find((w) => w.id === workbookId)?.certificationType ?? null;
      return list
        .filter((item) => item.questionCategory === category)
        .map((item) => toPublicQuiz(item, workbookId, cert));
    });
    return { status: 200, data: found };
  }

  if (method === "get" && path === "/admin/stats/overview") {
    return {
      status: 200,
      data: {
        totalUsers: 128,
        todayVisitors: 36,
        dailySignups: dailySeries(30, 2),
        monthlySignups: monthly(6),
        dailyVisitors: dailySeries(30, 14),
        monthlyVisitors: monthly(40),
      },
    };
  }
  if (method === "get" && path === "/admin/notices") return { status: 200, data: notices };
  if (method === "post" && path === "/admin/notices") {
    const notice: Notice = {
      id: `n${Date.now()}`,
      title: String(body.title ?? ""),
      body: String(body.body ?? ""),
      pinned: Boolean(body.pinned),
      createdAt: new Date().toISOString(),
    };
    notices = [notice, ...notices];
    return { status: 200, data: notice };
  }
  const noticeId = path.match(/^\/admin\/notices\/([^/]+)$/);
  if (noticeId && method === "patch") {
    notices = notices.map((n) =>
      n.id === noticeId[1]
        ? { ...n, title: String(body.title ?? n.title), body: String(body.body ?? n.body), pinned: Boolean(body.pinned) }
        : n,
    );
    return { status: 200, data: notices.find((n) => n.id === noticeId[1]) };
  }
  if (noticeId && method === "delete") {
    notices = notices.filter((n) => n.id !== noticeId[1]);
    return { status: 200, data: {} };
  }

  if (method === "get" && path === "/admin/questions") return { status: 200, data: workbooks };
  if (method === "post" && path === "/admin/questions") {
    const workbook: Workbook = {
      id: `wb-${Date.now()}`,
      certificationType: String(body.certificationType ?? ""),
      title: String(body.title ?? ""),
      summary: String(body.summary ?? ""),
      questionCount: Number(body.questionCount ?? 10),
      status: "draft",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    workbooks = [workbook, ...workbooks];
    items[workbook.id] = [];
    return { status: 200, data: workbook };
  }
  if (method === "get" && path === "/admin/question-categories") {
    return { status: 200, data: categories() };
  }
  if (method === "post" && path === "/admin/question-categories/recommend") {
    const options = Array.isArray(body.categories) ? body.categories : [];
    const hasExtra = options.some((option) => {
      if (!option || typeof option !== "object") return false;
      return "description" in option || "keywords" in option;
    });
    if (hasExtra) {
      return {
        status: 400,
        data: { message: "카테고리 추천에는 value만 보낼 수 있습니다." },
      };
    }
    const pool = categories();
    const ranked = (pool.length ? pool : ["네트워크", "보안", "스토리지"]).slice(0, 3);
    return {
      status: 200,
      data: ranked.map((category, index) => ({
        category,
        score: 0.86 - index * 0.12,
        maxSimilarity: 0.9 - index * 0.08,
        averageSimilarity: 0.74 - index * 0.07,
        similarQuestionCount: 4 - index,
      })),
    };
  }

  const adminItems = path.match(/^\/admin\/questions\/([^/]+)\/items$/);
  if (adminItems && method === "get") {
    const workbookId = adminItems[1];
    return {
      status: 200,
      data: (items[workbookId] ?? []).map((item) => toAdminItem(item, workbookId)),
    };
  }
  if (adminItems && method === "post") {
    const workbookId = adminItems[1];
    const workbook = workbooks.find((row) => row.id === workbookId);
    const list = items[workbookId] ?? [];
    const nextNumber = list.reduce((max, item) => Math.max(max, item.questionNumber), 0) + 1;
    if (workbook && nextNumber > workbook.questionCount) {
      return {
        status: 400,
        data: { message: `문제집 최대 문항 수(${workbook.questionCount})를 초과할 수 없습니다.` },
      };
    }
    const created: Item = {
      id: `q${Date.now()}`,
      questionNumber: nextNumber,
      questionDescription: String(body.questionDescription ?? ""),
      choices: Array.isArray(body.choices) ? (body.choices as string[]) : [],
      answer: String(body.answer ?? ""),
      hint: String(body.hint ?? ""),
      difficulty: String(body.difficulty ?? ""),
      questionCategory: String(body.questionCategory ?? ""),
      explanation: String(body.explanation ?? ""),
    };
    items[workbookId] = [...list, created].sort((a, b) => a.questionNumber - b.questionNumber);
    return { status: 200, data: toAdminItem(created, workbookId) };
  }
  const adminItem = path.match(/^\/admin\/questions\/([^/]+)\/items\/([^/]+)$/);
  if (adminItem && method === "patch") {
    const [workbookId, itemId] = [adminItem[1], adminItem[2]];
    items[workbookId] = (items[workbookId] ?? []).map((item) =>
      item.id === itemId
        ? {
            ...item,
            questionDescription: String(body.questionDescription ?? item.questionDescription),
            choices: Array.isArray(body.choices) ? (body.choices as string[]) : item.choices,
            answer: String(body.answer ?? item.answer),
            hint: String(body.hint ?? item.hint),
            difficulty: String(body.difficulty ?? item.difficulty),
            questionCategory: String(body.questionCategory ?? item.questionCategory),
            explanation: String(body.explanation ?? item.explanation ?? ""),
          }
        : item,
    );
    const updated = items[workbookId].find((item) => item.id === itemId);
    return { status: 200, data: updated ? toAdminItem(updated, workbookId) : updated };
  }
  if (adminItem && method === "delete") {
    const [workbookId, itemId] = [adminItem[1], adminItem[2]];
    items[workbookId] = (items[workbookId] ?? [])
      .filter((item) => item.id !== itemId)
      .sort((a, b) => a.questionNumber - b.questionNumber)
      .map((item, index) => ({ ...item, questionNumber: index + 1 }));
    return { status: 200, data: {} };
  }
  const adminWb = path.match(/^\/admin\/questions\/([^/]+)$/);
  if (adminWb && method === "patch") {
    const workbookId = adminWb[1];
    workbooks = workbooks.map((wb) =>
      wb.id === workbookId
        ? {
            ...wb,
            certificationType: String(body.certificationType ?? wb.certificationType),
            title: String(body.title ?? wb.title),
            summary: String(body.summary ?? wb.summary),
            questionCount: Number(body.questionCount ?? wb.questionCount),
            status: (body.status as Workbook["status"]) ?? wb.status,
            updatedAt: new Date().toISOString(),
          }
        : wb,
    );
    const updated = workbooks.find((wb) => wb.id === workbookId);
    return {
      status: 200,
      data: updated
        ? { ...updated, embeddingPending: body.status === "published" ? true : undefined }
        : updated,
    };
  }
  if (adminWb && method === "delete") {
    workbooks = workbooks.filter((wb) => wb.id !== adminWb[1]);
    delete items[adminWb[1]];
    return { status: 200, data: {} };
  }

  return { status: 404, data: { message: `mock에 없는 경로: ${method} ${path}` } };
}
