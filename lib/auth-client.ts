import { normalizeCertificationCode } from "@/lib/certifications";
import { fetchRefreshToken } from "@/lib/api/auth-refresh";

/** 같은 탭에서 localStorage 인증 변경 시 헤더 등이 구독할 이벤트 (`storage`는 다른 탭에서만 발생) */
export const AUTH_STORAGE_CHANGED_EVENT = "aws-quiz-auth-storage-changed";

const ACCESS_TOKEN_KEY = process.env.NEXT_PUBLIC_AUTH_TOKEN_KEY;
const REFRESH_TOKEN_KEY = process.env.NEXT_PUBLIC_AUTH_REFRESH_TOKEN_KEY;
export const AUTH_USER_KEY = process.env.NEXT_PUBLIC_AUTH_USER_KEY;

export type AuthUser = {
  id: number;
  email: string;
  name: string;
  role: string;
  targetCertificationType?: string | null;
  solvedWorkbookIds?: string[];
  hasPassword?: boolean;
  oauthProviders?: string[];
};

export type AuthTokenResponse = {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
};

export type AuthSnapshot = {
  isLoggedIn: boolean;
  isAdmin: boolean;
  user: AuthUser | null;
};

const LOGGED_OUT_SNAPSHOT: AuthSnapshot = {
  isLoggedIn: false,
  isAdmin: false,
  user: null,
};

let cachedSnapshotKey = "";
let cachedSnapshot: AuthSnapshot = LOGGED_OUT_SNAPSHOT;

function withNormalizedCert(user: AuthUser): AuthUser {
  return {
    ...user,
    targetCertificationType: normalizeCertificationCode(user.targetCertificationType),
  };
}

export function notifyAuthStorageChanged(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(AUTH_STORAGE_CHANGED_EVENT));
}

export function getAccessToken(): string | null {
  if (typeof window === "undefined" || !ACCESS_TOKEN_KEY) return null;
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getRefreshToken(): string | null {
  if (typeof window === "undefined" || !REFRESH_TOKEN_KEY) return null;
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function readStoredUser(): AuthUser | null {
  if (typeof window === "undefined" || !AUTH_USER_KEY) return null;
  const raw = localStorage.getItem(AUTH_USER_KEY);
  if (!raw) return null;
  try {
    return withNormalizedCert(JSON.parse(raw) as AuthUser);
  } catch {
    return null;
  }
}

export function updateStoredUser(user: AuthUser): void {
  if (typeof window === "undefined" || !AUTH_USER_KEY) return;
  localStorage.setItem(AUTH_USER_KEY, JSON.stringify(withNormalizedCert(user)));
  notifyAuthStorageChanged();
}

export function saveAuthSession(data: AuthTokenResponse): void {
  if (typeof window === "undefined" || !ACCESS_TOKEN_KEY || !REFRESH_TOKEN_KEY) {
    return;
  }
  localStorage.setItem(ACCESS_TOKEN_KEY, data.accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken);
  if (AUTH_USER_KEY) {
    localStorage.setItem(
      AUTH_USER_KEY,
      JSON.stringify(withNormalizedCert(data.user)),
    );
  }
  notifyAuthStorageChanged();
}

/** 저장된 액세스·리프레시 토큰·유저 정보 제거 후 구독 컴포넌트에 알림 */
export function clearClientAuthStorage(): void {
  if (typeof window === "undefined") return;
  if (ACCESS_TOKEN_KEY) localStorage.removeItem(ACCESS_TOKEN_KEY);
  if (REFRESH_TOKEN_KEY) localStorage.removeItem(REFRESH_TOKEN_KEY);
  if (AUTH_USER_KEY) localStorage.removeItem(AUTH_USER_KEY);
  notifyAuthStorageChanged();
}

export function getAuthSnapshot(): AuthSnapshot {
  if (typeof window === "undefined") return LOGGED_OUT_SNAPSHOT;
  const token = getAccessToken();
  const refreshToken = getRefreshToken();
  const user = readStoredUser();
  const isAdmin = user?.role === "admin";
  const snapshotKey = `${token ?? ""}|${refreshToken ?? ""}|${user ? JSON.stringify(user) : ""}`;
  if (snapshotKey === cachedSnapshotKey) return cachedSnapshot;
  cachedSnapshotKey = snapshotKey;
  cachedSnapshot = {
    isLoggedIn: Boolean(token || refreshToken),
    isAdmin,
    user,
  };
  return cachedSnapshot;
}

export function getServerAuthSnapshot(): AuthSnapshot {
  return LOGGED_OUT_SNAPSHOT;
}

export function subscribeAuthStore(onStoreChange: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(AUTH_STORAGE_CHANGED_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(AUTH_STORAGE_CHANGED_EVENT, onStoreChange);
  };
}

/** 인터셉터·세션 검증 공용 — refreshToken으로 access 재발급 */
export async function refreshAuthSession(): Promise<AuthTokenResponse | null> {
  if (!REFRESH_TOKEN_KEY) return null;
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  try {
    const data = await fetchRefreshToken(refreshToken);
    if (!data) return null;
    saveAuthSession(data);
    return data;
  } catch {
    return null;
  }
}
