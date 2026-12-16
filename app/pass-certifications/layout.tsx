import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SITE_ORIGIN } from "@/lib/seo";

export const metadata: Metadata = {
  title: "합격 인증",
  description:
    "AWS Quiz KR으로 준비한 이용자의 자격증 합격 후기와 인증 뱃지입니다. SAA-C03 등 취득 경험을 확인할 수 있습니다.",
  alternates: { canonical: `${SITE_ORIGIN}/pass-certifications` },
};

export default function PassCertificationsLayout({ children }: { children: ReactNode }) {
  return children;
}
