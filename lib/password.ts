/** BE 비밀번호 최소 길이와 맞춘 값입니다. */
export const PASSWORD_MIN_LENGTH = 8;

export const PASSWORD_RULE_TEXT = "비밀번호는 8자 이상이어야 합니다.";

export function isPasswordLongEnough(password: string): boolean {
  return password.length >= PASSWORD_MIN_LENGTH;
}
