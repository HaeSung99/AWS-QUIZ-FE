import type { AxiosAdapter } from "axios";
import type { Notice, Workbook, WorkbookAccuracy } from "@/lib/api/types";

/** 목 API가 꺼진 빌드에서 handle.ts 대신 연결되는 빈 모듈입니다. */
export function createMockAdapter(): AxiosAdapter {
  return async (config) => {
    throw new Error(`mock api is disabled (${config.url ?? ""})`);
  };
}

export function getMockNotices(): Notice[] {
  return [];
}

export function getMockPublicWorkbooks(): Workbook[] {
  return [];
}

export function getMockWorkbookAccuracy(): WorkbookAccuracy[] {
  return [];
}
