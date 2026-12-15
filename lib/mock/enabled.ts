/** 스크린샷·로컬 확인용. 기본값은 꺼짐이며, 프로덕션 빌드에서는 설정하지 않습니다. */
export function isMockApiEnabled(): boolean {
  return process.env.NEXT_PUBLIC_MOCK_API === "true";
}
