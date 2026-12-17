"use client";

import { LoginForm } from "@/components/login-form";
import { SocialLoginButtons } from "@/components/social-login-buttons";
import { SAMPLE_QUESTION } from "@/lib/sample-question";
import { pathAfterAuth } from "@/lib/guest-quiz";
import { safeReturnPath } from "@/lib/return-to";
import { useAuthSnapshot, useClientReady } from "@/lib/use-auth";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

function SampleQuestion() {
  const [selected, setSelected] = useState<string | null>(null);
  const revealed = selected !== null;

  return (
    <section className="rounded-lg border border-border-default bg-surface p-6 shadow-card" aria-label="예시 문제">
      <p className="text-xs font-semibold uppercase tracking-wide text-primary-text">예시 문제</p>
      <h2 className="mt-1 text-lg font-semibold">{SAMPLE_QUESTION.number}번</h2>
      <p className="mt-2 text-base leading-relaxed text-fg">{SAMPLE_QUESTION.description}</p>
      <div className="mt-4 flex flex-col gap-2">
        {SAMPLE_QUESTION.choices.map((choice, index) => {
          const isSelected = selected === choice;
          const isCorrect = choice === SAMPLE_QUESTION.answer;
          const showCorrect = revealed && isCorrect;
          const showWrong = revealed && isSelected && !isCorrect;
          return (
            <button
              key={choice}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelected(choice)}
              className={`cursor-pointer rounded-lg border px-3 py-2.5 text-left text-sm transition ${
                showCorrect
                  ? "border-success/50 bg-success-soft"
                  : showWrong
                    ? "border-danger/50 bg-danger-soft"
                    : isSelected
                      ? "border-primary bg-primary-soft"
                      : "border-border-strong bg-surface hover:border-primary/50 hover:bg-surface-hover"
              }`}
            >
              <span className="flex items-center gap-2">
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs font-medium ${
                    showCorrect
                      ? "border-success bg-success text-white"
                      : showWrong
                        ? "border-danger bg-danger text-white"
                        : isSelected
                          ? "border-primary bg-primary text-primary-fg"
                          : "border-border-strong text-fg-muted"
                  }`}
                >
                  {index + 1}
                </span>
                <span className={isSelected || showCorrect ? "font-medium text-fg" : "text-fg"}>{choice}</span>
              </span>
            </button>
          );
        })}
      </div>
      {revealed ? (
        <div className="mt-3 text-sm leading-relaxed">
          <p className={selected === SAMPLE_QUESTION.answer ? "text-success" : "text-danger"}>
            {selected === SAMPLE_QUESTION.answer ? "정답입니다." : `오답입니다. 정답은 ${SAMPLE_QUESTION.answer}입니다.`}
          </p>
          <p className="mt-2 rounded-lg border border-border-default bg-surface-2 px-3 py-2 text-xs text-fg-muted">
            해설: {SAMPLE_QUESTION.explanation}
          </p>
        </div>
      ) : (
        <p className="mt-3 text-xs text-fg-subtle">보기를 고르면 정답과 해설이 나타납니다.</p>
      )}
    </section>
  );
}

function StartPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const ready = useClientReady();
  const { isLoggedIn } = useAuthSnapshot();
  const returnTo = safeReturnPath(searchParams.get("returnTo"));
  const destination = pathAfterAuth(returnTo);
  const loginFailed = searchParams.get("notice") === "login";

  useEffect(() => {
    if (!ready || !isLoggedIn) return;
    router.replace(destination);
  }, [ready, isLoggedIn, destination, router]);

  if (!ready || isLoggedIn) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-canvas px-4 text-fg">
        <p className="text-sm text-fg-muted">{isLoggedIn ? "문제로 이동 중" : "확인 중"}</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-canvas px-4 py-8 text-fg">
      <div className="mx-auto grid w-full max-w-5xl gap-6 lg:grid-cols-2 lg:items-start">
        <div className="flex flex-col gap-4">
          <header>
            <h1 className="text-2xl font-semibold">로그인하면 문제가 이렇게 나와요</h1>
            <p className="mt-2 text-sm leading-relaxed text-fg-muted">
              로그인하면 풀이 기록이 저장되고, 오답 복습, 실전 모의고사, 약점 분석을 이어서 쓸 수 있습니다.
            </p>
          </header>
          <SampleQuestion />
        </div>
        <section className="rounded-xl border border-border-default bg-surface p-6 shadow-card">
          <h2 className="text-lg font-semibold">로그인</h2>
          {loginFailed ? (
            <p className="mt-2 text-sm text-warning">가입은 되었지만 자동 로그인에 실패했습니다. 아래에서 로그인해 주세요.</p>
          ) : (
            <p className="mt-2 text-sm text-fg-muted">로그인하면 보려던 문제로 돌아갑니다.</p>
          )}
          <LoginForm returnTo={destination} replace idPrefix="start-login" />
          <SocialLoginButtons returnTo={destination} />
          <Link
            href={`/signup?returnTo=${encodeURIComponent(destination)}`}
            className="mt-4 inline-flex w-full items-center justify-center rounded-lg border border-border-strong px-3 py-2 text-sm font-medium text-fg hover:bg-surface-hover"
          >
            회원가입
          </Link>
        </section>
      </div>
    </main>
  );
}

export default function StartPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-canvas text-fg">
          <p className="text-sm text-fg-muted">확인 중</p>
        </main>
      }
    >
      <StartPageContent />
    </Suspense>
  );
}
