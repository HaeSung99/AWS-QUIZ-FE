export const EMBEDDING_PENDING_MESSAGE =
  "내용은 저장됐고 추천 색인은 나중에 다시 시도합니다.";

export function saveFeedback(
  embeddingPending: boolean | undefined,
  successMessage: string,
): { message: string; tone: "success" | "warning" } {
  if (embeddingPending) {
    return { message: EMBEDDING_PENDING_MESSAGE, tone: "warning" };
  }
  return { message: successMessage, tone: "success" };
}
