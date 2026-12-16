import { safeReturnPath } from "./return-to.ts";

/** 비로그인 풀이 안내. 네비게이션에는 두지 않습니다. */
export const GUEST_START_PATH = "/start";

/** 퀴즈로 돌아가기 전 안내 페이지 주소. 잘못된 returnTo는 `/`로 둡니다. */
export function guestStartHref(target: string | null | undefined): string {
  const safe = safeReturnPath(target) ?? "/";
  return `${GUEST_START_PATH}?returnTo=${encodeURIComponent(safe)}`;
}

/** 가입·로그인 뒤에 이동할 경로. 외부 주소는 `/`입니다. */
export function pathAfterAuth(returnTo: string | null | undefined): string {
  return safeReturnPath(returnTo) ?? "/";
}
