/** 인증코드 발송 응답. 가입 여부는 문구로 구분하지 않고 서버 메시지를 그대로 씁니다. */
export function formatDevCodeMessage(
  data: { message?: string; devCode?: string } | null | undefined,
  fallback = "인증코드 발송 완료",
): string {
  const base = data?.message ?? fallback;
  if (process.env.NODE_ENV === "development" && data?.devCode) {
    return `${base} (개발코드: ${data.devCode})`;
  }
  return base;
}
