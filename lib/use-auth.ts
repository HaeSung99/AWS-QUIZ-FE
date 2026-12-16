"use client";

import {
  getAuthSnapshot,
  getServerAuthSnapshot,
  subscribeAuthStore,
} from "@/lib/auth-client";
import { useSyncExternalStore } from "react";

export function useAuthSnapshot() {
  return useSyncExternalStore(
    subscribeAuthStore,
    getAuthSnapshot,
    getServerAuthSnapshot,
  );
}

/** 서버 HTML과 첫 클라이언트 렌더를 맞춘 뒤 localStorage를 읽기 위한 플래그 */
export function useClientReady() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}
