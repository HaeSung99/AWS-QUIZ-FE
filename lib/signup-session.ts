/** 가입 응답만으로 세션을 저장할 수 있는지. 토큰이나 사용자가 없으면 로그인 API를 한 번 더 부릅니다. */
export function signupHasSession(
  data:
    | {
        accessToken?: string;
        refreshToken?: string;
        user?: unknown;
      }
    | null
    | undefined,
): boolean {
  return Boolean(
    data &&
      typeof data.accessToken === "string" &&
      data.accessToken.length > 0 &&
      typeof data.refreshToken === "string" &&
      data.refreshToken.length > 0 &&
      data.user,
  );
}
