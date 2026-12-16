import localFont from "next/font/local";

/**
 * 한글이 포함된 Noto Sans KR. 외부 CSS @import 없이 같은 글꼴을 씁니다.
 * Regular 한 파일만 둡니다. 굵은 단계는 이 글꼴에서 합성되며, 굵기마다 파일을 넣으면
 * 느린 망에서 첫 글자 표시가 그 용량만큼 늦어집니다.
 */
export const notoSansKr = localFont({
  src: [{ path: "./fonts/NotoSansKR-400.woff2", weight: "400", style: "normal" }],
  variable: "--font-noto",
  display: "swap",
  preload: false,
  fallback: ["Apple SD Gothic Neo", "Malgun Gothic", "WenQuanYi Micro Hei", "sans-serif"],
});
