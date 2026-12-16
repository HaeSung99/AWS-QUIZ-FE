export type ReviewSummary = {
  dueToday: number;
  overdue: number;
  graduated: number;
};

/** 홈·마이페이지 카드에 쓸 문구. 0이면 빈 상태 문장입니다. */
export function reviewDueLabel(dueToday: number): string {
  if (!Number.isFinite(dueToday) || dueToday <= 0) return "오늘 복습할 문항이 없습니다";
  return `오늘 복습 ${Math.floor(dueToday)}문항`;
}

const REVIEW_LADDER_DAYS = [1, 3, 7, 14, 30];

/** 채점 직후 안내. 틀리면 1일, 맞히면 문서의 다음 간격입니다. */
export function nextReviewMessage(correct: boolean, intervalDays: number | undefined): string {
  if (!correct) return "다음 복습은 1일 뒤입니다.";
  const current = intervalDays && intervalDays > 0 ? intervalDays : 1;
  if (current >= 30) return "이 문항은 복습을 마쳤습니다.";
  const index = REVIEW_LADDER_DAYS.indexOf(current);
  const next = index >= 0 ? REVIEW_LADDER_DAYS[index + 1] : REVIEW_LADDER_DAYS[0];
  return `다음 복습은 ${next}일 뒤입니다.`;
}
