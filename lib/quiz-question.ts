import type { QuizQuestion } from "@/lib/api/types";

type RawQuestion = Partial<QuizQuestion> & {
  _id?: string;
  /** 문제집 id. 채점 body의 questionId로 쓰면 안 된다. */
  questionId?: string;
  answer?: string;
  explanation?: string;
  intervalDays?: number;
};

/**
 * 풀이 중 응답에서 정답·해설을 제거한다.
 * 채점에 쓰는 id는 문항 Mongo `_id`(`id` 또는 `_id`)다.
 * 응답의 `questionId`는 문제집 id이므로 사용하지 않는다.
 */
export function toQuizQuestions(data: unknown): QuizQuestion[] {
  if (!Array.isArray(data)) return [];
  const questions: QuizQuestion[] = [];
  for (const row of data) {
    if (!row || typeof row !== "object") continue;
    const raw = row as RawQuestion;
    const id = String(raw.id ?? raw._id ?? "");
    if (!id) continue;
    questions.push({
      id,
      questionNumber: Number(raw.questionNumber ?? 0),
      questionDescription: String(raw.questionDescription ?? ""),
      choices: Array.isArray(raw.choices) ? raw.choices.map(String) : [],
      hint: raw.hint,
      difficulty: raw.difficulty,
      questionCategory: raw.questionCategory,
      certificationType: raw.certificationType ?? null,
      similarity: raw.similarity,
      recommendReason: raw.recommendReason,
      answerCount: Number(raw.answerCount ?? 1) || 1,
      reviewIntervalDays:
        typeof raw.intervalDays === "number" ? raw.intervalDays : undefined,
    });
  }
  return questions;
}
