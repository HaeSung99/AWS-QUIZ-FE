import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminFrame } from "@/components/admin/admin-frame";

export const metadata: Metadata = {
  title: "관리자",
  description: "AWS Quiz KR 관리자 화면. 공지·문제집·통계를 관리합니다.",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminFrame>{children}</AdminFrame>;
}
