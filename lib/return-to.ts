/** `/`로 시작하고 `//`, `/\`로 시작하지 않는 같은 사이트 경로만 허용합니다. */
export function safeReturnPath(value: string | null | undefined): string | null {
  if (!value) return null;
  if (!value.startsWith("/")) return null;
  if (value.startsWith("//") || value.startsWith("/\\")) return null;
  return value;
}
