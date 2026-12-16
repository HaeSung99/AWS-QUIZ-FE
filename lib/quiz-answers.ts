export type GradeAnswer = {
  questionId: string;
  selected: string | null;
};

/** 채점 body의 answers 한 칸. 문항 id와 선택지만 넣습니다. */
export function buildGradeAnswers(
  questions: ReadonlyArray<{ id: string }>,
  answers: Readonly<Record<string, string | null | undefined>>,
): GradeAnswer[] {
  return questions.map((question) => ({
    questionId: question.id,
    selected: answers[question.id] ?? null,
  }));
}
