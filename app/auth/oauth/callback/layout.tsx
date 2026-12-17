import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "소셜 로그인",
  robots: { index: false, follow: false },
};

export default function OAuthCallbackLayout({ children }: { children: React.ReactNode }) {
  return children;
}
