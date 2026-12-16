import assert from "node:assert/strict";
import test from "node:test";
import { isPasswordLongEnough, PASSWORD_MIN_LENGTH, PASSWORD_RULE_TEXT } from "../lib/password.ts";
import { buildGradeAnswers } from "../lib/quiz-answers.ts";
import { quizKeyCommand } from "../lib/quiz-keys.ts";
import { clearQuizProgress, quizProgressKey, readQuizProgress, writeQuizProgress } from "../lib/quiz-progress.ts";
import { safeReturnPath } from "../lib/return-to.ts";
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
  assert.deepEqual(readQuizProgress(storage, key), { answers: { q1: "두번째" }, currentIndex: 2 });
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
  assert.doesNotMatch(submitStatsNotice({ isLoggedIn: false, isAdmin: false }), /집계됩니다/);
  assert.doesNotMatch(submitStatsNotice({ isLoggedIn: true, isAdmin: true }), /집계됩니다/);
  assert.match(submitStatsNotice({ isLoggedIn: true, isAdmin: false }), /집계됩니다/);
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
