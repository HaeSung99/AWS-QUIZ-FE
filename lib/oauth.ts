import { safeReturnPath } from "./return-to.ts";

export const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  provider_denied: "로그인을 취소했습니다.",
  missing_code: "로그인에 필요한 인증 코드가 없습니다.",
  invalid_state: "로그인 요청이 만료되었거나 올바르지 않습니다. 다시 시도해 주세요.",
  not_configured: "선택한 로그인 방식이 설정되어 있지 않습니다.",
  provider_failed: "로그인 제공자에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.",
  unknown_provider: "지원하지 않는 로그인 방식입니다.",
};

export function oauthErrorMessage(error: string | null | undefined): string {
  if (!error) return "로그인에 실패했습니다. 다시 시도해 주세요.";
  return OAUTH_ERROR_MESSAGES[error] ?? "로그인에 실패했습니다. 다시 시도해 주세요.";
}

/** 콜백의 returnTo. 외부 주소와 `//`는 `/`입니다. */
export function callbackReturnPath(value: string | null | undefined): string {
  return safeReturnPath(value) ?? "/";
}

/** 소셜 로그인 실패 뒤 돌아갈 주소. 갈 곳이 없으면 로그인 화면입니다. */
export function oauthErrorBackHref(returnTo: string | null | undefined): string {
  const safe = callbackReturnPath(returnTo);
  if (safe === "/") return "/login";
  return `/start?returnTo=${encodeURIComponent(safe)}`;
}

export function oauthStartUrl(
  apiBase: string,
  provider: "google" | "kakao",
  returnTo: string | null | undefined,
): string {
  const base = apiBase.replace(/\/$/, "");
  const safe = callbackReturnPath(returnTo);
  return `${base}/auth/oauth/${provider}/start?returnTo=${encodeURIComponent(safe)}`;
}

export function isInternalOAuthEmail(email: string | null | undefined): boolean {
  return Boolean(email && email.toLowerCase().trim().endsWith("@oauth.local"));
}

export function oauthProviderLabel(provider: string): string {
  if (provider === "google") return "Google";
  if (provider === "kakao") return "카카오";
  return provider;
}

/** 비밀번호 변경 폼을 보여줄지. 응답에 필드가 없으면 기존 계정으로 보고 폼을 유지합니다. */
export function accountPasswordState(user: {
  hasPassword?: boolean;
  email?: string | null;
  oauthProviders?: string[] | null;
}): { showChangeForm: boolean; providers: string[]; suggestReset: boolean } {
  const hasPassword = user.hasPassword !== false;
  const providers = Array.isArray(user.oauthProviders) ? user.oauthProviders : [];
  return {
    showChangeForm: hasPassword,
    providers,
    suggestReset: !hasPassword && !isInternalOAuthEmail(user.email),
  };
}
