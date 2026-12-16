"use client";

import { authApi } from "@/lib/api";
import { getAccessToken, getRefreshToken } from "@/lib/auth-client";
import { useEffect } from "react";

/**
 * 앱 진입 시 access JWT 유효성 확인.
 * 401 재발급은 axios 인터셉터만 담당하고, 여기서는 me()만 호출합니다.
 */
export function AuthSessionValidator() {
  useEffect(() => {
    if (!getAccessToken() && !getRefreshToken()) return;
    void authApi.me().catch(() => {
      /* 재발급 실패 시 인터셉터가 저장소를 비웁니다. */
    });
  }, []);

  return null;
}
