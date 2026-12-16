export type QuizKeyCommand =
  | { type: "prev" }
  | { type: "next" }
  | { type: "select"; index: number };

export function quizKeyCommand(
  key: string,
  state: { confirmOpen: boolean; index: number; total: number; choiceCount: number },
): QuizKeyCommand | null {
  if (state.confirmOpen || state.total <= 0) return null;
  if (key === "ArrowLeft" && state.index > 0) return { type: "prev" };
  if (key === "ArrowRight" && state.index < state.total - 1) return { type: "next" };
  if (/^[1-9]$/.test(key)) {
    const number = Number(key);
    if (number >= 1 && number <= state.choiceCount) return { type: "select", index: number - 1 };
  }
  return null;
}
