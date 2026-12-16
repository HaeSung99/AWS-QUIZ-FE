import assert from "node:assert/strict";
import test from "node:test";
import { isPasswordLongEnough, PASSWORD_MIN_LENGTH, PASSWORD_RULE_TEXT } from "../lib/password.ts";
import { toggleChoice } from "../lib/answer-value.ts";
import { remainingMs, formatRemaining } from "../lib/exam-time.ts";
import { reviewDueLabel } from "../lib/review-schedule.ts";
import { buildGradeAnswers } from "../lib/quiz-answers.ts";
import { quizKeyCommand } from "../lib/quiz-keys.ts";
import { clearQuizProgress, quizProgressKey, readQuizProgress, writeQuizProgress } from "../lib/quiz-progress.ts";
import { guestStartHref, pathAfterAuth } from "../lib/guest-quiz.ts";
import { safeReturnPath } from "../lib/return-to.ts";
import { signupHasSession } from "../lib/signup-session.ts";
import { countsTowardStats, submitStatsNotice } from "../lib/submit-notice.ts";
import { formatDevCodeMessage } from "../lib/email-message.ts";

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
  };
}

test("채점 answers는 문항 id와 selected만 담는다", () => {
  const answers = buildGradeAnswers(
    [{ id: "item-1", questionId: "workbook-1" }, { id: "item-2" }],
    { "item-1": "보기", "workbook-1": "잘못된 키" },
  );
  assert.deepEqual(answers, [
    { questionId: "item-1", selected: "보기" },
    { questionId: "item-2", selected: null },
  ]);
  for (const row of answers) {
    assert.deepEqual(Object.keys(row).sort(), ["questionId", "selected"]);
  }
  assert.notEqual(answers[0]?.questionId, "workbook-1");
});

test("returnTo는 같은 사이트 경로만 허용한다", () => {
  assert.equal(safeReturnPath("/Quiz?daily=true"), "/Quiz?daily=true");
  assert.equal(safeReturnPath("/login"), "/login");
  assert.equal(safeReturnPath("//evil.example"), null);
  assert.equal(safeReturnPath("/\\evil"), null);
  assert.equal(safeReturnPath("https://evil.example"), null);
  assert.equal(safeReturnPath(null), null);
});

test("비로그인 퀴즈는 안내 페이지로 가고 returnTo를 검증한다", () => {
  const quiz = "/Quiz?workbookId=wb-1";
  const href = guestStartHref(quiz);
  assert.equal(href.startsWith("/start?returnTo="), true);
  assert.equal(href.includes("/login"), false);
  const params = new URLSearchParams(href.slice(href.indexOf("?") + 1));
  assert.equal(params.get("returnTo"), quiz);
  assert.equal(guestStartHref("//evil.example"), `/start?returnTo=${encodeURIComponent("/")}`);
  assert.equal(guestStartHref("/\\evil"), `/start?returnTo=${encodeURIComponent("/")}`);
  assert.equal(pathAfterAuth("/exam/abc"), "/exam/abc");
  assert.equal(pathAfterAuth("https://evil.example"), "/");
  assert.equal(pathAfterAuth(null), "/");
});

test("가입 응답에 세션이 없으면 로그인으로 이어 간다", () => {
  assert.equal(signupHasSession({ accessToken: "a", refreshToken: "b", user: { id: 1 } }), true);
  assert.equal(signupHasSession({ accessToken: "a", refreshToken: "b" }), false);
  assert.equal(signupHasSession({ message: "ok" }), false);
  assert.equal(signupHasSession(null), false);
});

test("비밀번호는 8자 이상만 통과한다", () => {
  assert.equal(PASSWORD_MIN_LENGTH, 8);
  assert.match(PASSWORD_RULE_TEXT, /8자 이상/);
  assert.equal(isPasswordLongEnough("1234567"), false);
  assert.equal(isPasswordLongEnough("12345678"), true);
});

test("진행 중 답안을 모드별로 저장하고 복구한 뒤 지운다", () => {
  const storage = memoryStorage();
  const key = quizProgressKey({ workbookId: "wb-1" });
  assert.equal(key, "aws-quiz-progress:workbook:wb-1");
  assert.notEqual(key, quizProgressKey({ isDaily: true }));
  assert.notEqual(key, quizProgressKey({ category: "네트워크" }));
  writeQuizProgress(storage, key, { answers: { q1: "두번째" }, currentIndex: 2 });
  assert.deepEqual(readQuizProgress(storage, key), {
    answers: { q1: "두번째" },
    currentIndex: 2,
    flagged: [],
  });
  writeQuizProgress(storage, key, { answers: { q6: ["정적 파일", "비밀 금고"] }, currentIndex: 1, flagged: ["q6"] });
  assert.deepEqual(readQuizProgress(storage, key)?.answers.q6, ["정적 파일", "비밀 금고"]);
  clearQuizProgress(storage, key);
  assert.equal(readQuizProgress(storage, key), null);
});

test("퀴즈 숫자 키는 보기 선택이고 확인 창에서는 무시한다", () => {
  const base = { confirmOpen: false, index: 1, total: 5, choiceCount: 4 };
  assert.deepEqual(quizKeyCommand("2", base), { type: "select", index: 1 });
  assert.deepEqual(quizKeyCommand("5", base), null);
  assert.deepEqual(quizKeyCommand("ArrowLeft", base), { type: "prev" });
  assert.deepEqual(quizKeyCommand("ArrowRight", { ...base, index: 4 }), null);
  assert.equal(quizKeyCommand("1", { ...base, confirmOpen: true }), null);
});

test("통계에 들어가지 않는 제출에는 집계 문구를 쓰지 않는다", () => {
  assert.equal(countsTowardStats({ isLoggedIn: false, isAdmin: false }), false);
  assert.equal(countsTowardStats({ isLoggedIn: true, isAdmin: true }), false);
  assert.equal(countsTowardStats({ isLoggedIn: true, isAdmin: false }), true);
  assert.equal(submitStatsNotice({ isLoggedIn: false, isAdmin: false }), "");
  assert.doesNotMatch(submitStatsNotice({ isLoggedIn: false, isAdmin: false }), /저장되지|집계되지/);
  assert.doesNotMatch(submitStatsNotice({ isLoggedIn: true, isAdmin: true }), /집계됩니다/);
  assert.match(submitStatsNotice({ isLoggedIn: true, isAdmin: false }), /집계됩니다/);
});

test("복수 선택은 토글되고 개수를 넘지 않는다", () => {
  assert.equal(toggleChoice(undefined, "가", 1), "가");
  assert.equal(toggleChoice("가", "나", 1), "나");
  assert.deepEqual(toggleChoice(undefined, "가", 2), ["가"]);
  assert.deepEqual(toggleChoice(["가"], "가", 2), []);
  assert.deepEqual(toggleChoice(["가"], "나", 2), ["가", "나"]);
  assert.deepEqual(toggleChoice(["가", "나"], "다", 2), ["가", "나"]);
});

test("복수 정답 채점 body의 selected는 배열이다", () => {
  const answers = buildGradeAnswers(
    [
      { id: "single", answerCount: 1 },
      { id: "multi", answerCount: 2 },
      { id: "empty", answerCount: 2 },
    ],
    { single: "하나만", multi: ["가", "나"], empty: [] },
  );
  assert.deepEqual(answers, [
    { questionId: "single", selected: "하나만" },
    { questionId: "multi", selected: ["가", "나"] },
    { questionId: "empty", selected: null },
  ]);
});

test("남은 시간은 서버 마감 시각에서 계산한다", () => {
  const deadline = "2026-12-16T10:00:30.000Z";
  assert.equal(remainingMs(deadline, Date.parse("2026-12-16T10:00:00.000Z")), 30_000);
  assert.equal(remainingMs(deadline, Date.parse("2026-12-16T10:01:00.000Z")), 0);
  assert.equal(formatRemaining(30_000), "00:30");
  assert.equal(formatRemaining(3_661_000), "1:01:01");
});

test("복습 카드는 0과 양수를 다르게 보여 준다", () => {
  assert.equal(reviewDueLabel(0), "오늘 복습할 문항이 없습니다");
  assert.equal(reviewDueLabel(-1), "오늘 복습할 문항이 없습니다");
  assert.equal(reviewDueLabel(3), "오늘 복습 3문항");
});

test("인증코드 발송 문구는 서버 메시지를 바꾸지 않는다", () => {
  const previous = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  try {
    const unified = "인증 메일을 보냈습니다. 받은 편지함을 확인해 주세요.";
    assert.equal(formatDevCodeMessage({ message: unified }), unified);
    assert.equal(formatDevCodeMessage({ message: "이미 가입된 이메일입니다." }), "이미 가입된 이메일입니다.");
    assert.equal(formatDevCodeMessage({ message: unified, devCode: "123456" }), unified);
  } finally {
    process.env.NODE_ENV = previous;
  }
});
