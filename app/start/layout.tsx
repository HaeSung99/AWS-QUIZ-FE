import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "문제 풀이 안내",
  description: "로그인하면 문제집, 복습, 모의고사, 약점 분석을 이어서 풀 수 있습니다.",
  robots: { index: false, follow: false },
};

export default function StartLayout({ children }: { children: React.ReactNode }) {
  return children;
}
