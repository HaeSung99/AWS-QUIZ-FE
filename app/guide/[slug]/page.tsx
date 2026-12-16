import Link from "next/link";

export default async function GuideArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <main className="flex min-h-screen flex-1 flex-col items-center justify-center bg-canvas px-4 text-fg">
      <p className="text-fg-muted">
        가이드 <span className="text-fg">{slug}</span> 준비 중입니다.
      </p>
      <Link
        href="/"
        className="mt-4 text-sm text-primary-text underline-offset-2 hover:underline"
      >
        ← 메인으로
      </Link>
    </main>
  );
}
