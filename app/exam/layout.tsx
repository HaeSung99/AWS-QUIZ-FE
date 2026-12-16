import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "실전 모의고사",
  description: "자격증을 고르고 제한 시간 안에 모의고사를 풉니다. 점수는 정답 비율의 1000점 환산이며 AWS 실제 채점이 아닙니다.",
  robots: { index: false, follow: false },
};

export default function ExamLayout({ children }: { children: React.ReactNode }) {
  return children;
}
