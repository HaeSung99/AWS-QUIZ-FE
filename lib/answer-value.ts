/** 단일 정답은 문자열, 복수 정답은 문자열 배열입니다. */
export type StoredAnswer = string | string[];

export function answerList(value: StoredAnswer | null | undefined): string[] {
  if (value == null) return [];
  const raw = Array.isArray(value) ? value : [value];
  return raw.map((item) => item.trim()).filter(Boolean);
}

export function isAnswerFilled(value: StoredAnswer | null | undefined): boolean {
  return answerList(value).length > 0;
}

/**
 * 보기를 고르거나 해제합니다.
 * 고를 개수가 1이면 그 보기로 바꿉니다.
 * 2 이상이면 토글하고, 이미 N개면 새 보기는 더하지 않습니다.
 */
export function toggleChoice(
  current: StoredAnswer | null | undefined,
  choice: string,
  answerCount: number,
): StoredAnswer {
  const limit = Math.max(1, answerCount || 1);
  if (limit <= 1) return choice;
  const list = answerList(current);
  if (list.includes(choice)) {
    const next = list.filter((item) => item !== choice);
    return next;
  }
  if (list.length >= limit) return list;
  return [...list, choice];
}

export function formatAnswerList(value: StoredAnswer | string[] | null | undefined): string {
  return answerList(value).join(", ");
}

export function toCorrectAnswerList(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  if (typeof value === "string" && value.trim()) return [value.trim()];
  return [];
}

export function sameAnswerSet(left: StoredAnswer | null | undefined, right: StoredAnswer | null | undefined): boolean {
  const a = [...new Set(answerList(left))];
  const b = [...new Set(answerList(right))];
  return a.length === b.length && a.every((item) => b.includes(item));
}
