/** 통계에 들어가지 않는 제출에는 집계 문구를 쓰지 않습니다. */
export function submitStatsNotice(input: { isLoggedIn: boolean; isAdmin: boolean }): string {
  if (!input.isLoggedIn) {
    return "로그인하지 않은 제출은 학습 기록과 정답률에 집계되지 않습니다.";
  }
  if (input.isAdmin) {
    return "관리자 제출은 통계에 반영되지 않습니다.";
  }
  return "최초 제출만 정답률로 집계됩니다.";
}

export function countsTowardStats(input: { isLoggedIn: boolean; isAdmin: boolean }): boolean {
  return input.isLoggedIn && !input.isAdmin;
}
