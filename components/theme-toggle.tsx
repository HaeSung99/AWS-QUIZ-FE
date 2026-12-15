"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";

type Theme = "light" | "dark" | "system";

const STORAGE_KEY = "aws-quiz-theme";

function getStoredTheme(): Theme {
  if (typeof window === "undefined") return "system";
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === "light" || stored === "dark" || stored === "system") {
    return stored;
  }
  return "system";
}

function getEffectiveTheme(theme: Theme): "light" | "dark" {
  if (theme === "system") {
    if (typeof window === "undefined") return "light";
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }
  return theme;
}

function applyTheme(theme: Theme) {
  const effective = getEffectiveTheme(theme);
  document.documentElement.classList.toggle("dark", effective === "dark");
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute(
      "content",
      effective === "dark" ? "#1E1A17" : "#FBF7F1"
    );
  }
}

type ThemeSnapshot = { preference: Theme; effective: "light" | "dark" };

const SERVER_SNAPSHOT: ThemeSnapshot = { preference: "system", effective: "light" };
const listeners: Set<() => void> = new Set();
let cachedSnapshot: ThemeSnapshot = SERVER_SNAPSHOT;

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

function getSnapshot(): ThemeSnapshot {
  return cachedSnapshot;
}

function getServerSnapshot(): ThemeSnapshot {
  return SERVER_SNAPSHOT;
}

function readClientSnapshot(): ThemeSnapshot {
  const preference = getStoredTheme();
  const effective =
    preference === "system"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"
      : preference;
  return { preference, effective };
}

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

export function ThemeToggle() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const theme = snapshot.preference;

  useEffect(() => {
    cachedSnapshot = readClientSnapshot();
    applyTheme(cachedSnapshot.preference);
    notifyListeners();

    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        cachedSnapshot = readClientSnapshot();
        applyTheme(cachedSnapshot.preference);
        notifyListeners();
      }
    };

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const onMediaChange = () => {
      if (cachedSnapshot.preference === "system") {
        cachedSnapshot = readClientSnapshot();
        applyTheme("system");
        notifyListeners();
      }
    };

    window.addEventListener("storage", onStorage);
    mediaQuery.addEventListener("change", onMediaChange);

    return () => {
      window.removeEventListener("storage", onStorage);
      mediaQuery.removeEventListener("change", onMediaChange);
    };
  }, []);

  const setTheme = useCallback((newTheme: Theme) => {
    localStorage.setItem(STORAGE_KEY, newTheme);
    cachedSnapshot = readClientSnapshot();
    applyTheme(newTheme);
    notifyListeners();
  }, []);

  const cycleTheme = useCallback(() => {
    const order: Theme[] = ["light", "dark", "system"];
    const currentIndex = order.indexOf(theme);
    const nextIndex = (currentIndex + 1) % order.length;
    setTheme(order[nextIndex]);
  }, [theme, setTheme]);

  const effectiveTheme = snapshot.effective;

  const label =
    theme === "system"
      ? `시스템 설정 (${effectiveTheme === "dark" ? "다크" : "라이트"})`
      : theme === "dark"
        ? "다크 모드"
        : "라이트 모드";

  return (
    <button
      type="button"
      onClick={cycleTheme}
      className="inline-flex items-center justify-center rounded-lg border border-border-strong p-2 text-fg-muted transition hover:bg-surface-hover hover:text-fg"
      aria-label={`현재 ${label}, 클릭해서 테마 변경`}
      title={`현재 ${label}`}
    >
      {effectiveTheme === "dark" ? (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
          className="h-4 w-4"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M7.455 2.004a.75.75 0 01.26.77 7 7 0 009.958 7.967.75.75 0 011.067.853A8.5 8.5 0 116.647 1.921a.75.75 0 01.808.083z"
            clipRule="evenodd"
          />
        </svg>
      ) : (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
          className="h-4 w-4"
          aria-hidden="true"
        >
          <path d="M10 2a.75.75 0 01.75.75v1.5a.75.75 0 01-1.5 0v-1.5A.75.75 0 0110 2zM10 15a.75.75 0 01.75.75v1.5a.75.75 0 01-1.5 0v-1.5A.75.75 0 0110 15zM10 7a3 3 0 100 6 3 3 0 000-6zM15.657 5.404a.75.75 0 10-1.06-1.06l-1.061 1.06a.75.75 0 001.06 1.06l1.06-1.06zM6.464 14.596a.75.75 0 10-1.06-1.06l-1.061 1.06a.75.75 0 001.06 1.06l1.06-1.06zM18 10a.75.75 0 01-.75.75h-1.5a.75.75 0 010-1.5h1.5A.75.75 0 0118 10zM5 10a.75.75 0 01-.75.75h-1.5a.75.75 0 010-1.5h1.5A.75.75 0 015 10zM14.596 15.657a.75.75 0 001.06-1.06l-1.06-1.061a.75.75 0 10-1.06 1.06l1.06 1.06zM5.404 6.464a.75.75 0 001.06-1.06l-1.06-1.061a.75.75 0 10-1.06 1.06l1.06 1.06z" />
        </svg>
      )}
      {theme === "system" && (
        <span className="ml-0.5 text-[8px] font-medium uppercase tracking-tight text-fg-subtle">
          A
        </span>
      )}
    </button>
  );
}
