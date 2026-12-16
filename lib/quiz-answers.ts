import { answerList, type StoredAnswer } from "./answer-value.ts";

export type GradeAnswer = {
  questionId: string;
  selected: string | string[] | null;
};

function selectedPayload(value: StoredAnswer | null | undefined, answerCount: number): string | string[] | null {
  const list = answerList(value);
  if (list.length === 0) return null;
  if ((answerCount || 1) <= 1) return list[0] ?? null;
  return list.slice(0, answerCount);
}

/** 채점 body의 answers 한 칸. 문항 id와 선택지만 넣습니다. */
export function buildGradeAnswers(
  questions: ReadonlyArray<{ id: string; answerCount?: number }>,
  answers: Readonly<Record<string, StoredAnswer | null | undefined>>,
): GradeAnswer[] {
  return questions.map((question) => ({
    questionId: question.id,
    selected: selectedPayload(answers[question.id], question.answerCount ?? 1),
  }));
}
