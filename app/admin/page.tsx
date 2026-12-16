"use client";

import { adminApi, getApiErrorMessage, isApiConfigured } from "@/lib/api";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";

type AuthUser = { id: number; email: string; name: string; role: "user" | "admin" };
type VisitorBreakdown = { human?: number; bot?: number; unknown?: number };
type DailyRow = { date: string; count: number } & VisitorBreakdown;
type MonthlyRow = { month: string; count: number } & VisitorBreakdown;
type AdminOverview = {
  totalUsers: number;
  todayVisitors: number;
  dailySignups: DailyRow[];
  monthlySignups: MonthlyRow[];
  dailyVisitors: DailyRow[];
  monthlyVisitors: MonthlyRow[];
};

const LINE_CHART = { w: 560, h: 210, padL: 44, padR: 12, padT: 12, padB: 52 };

function formatMonthLabel(ym: string) {
  const [y, m] = ym.split("-");
  if (!y || !m) return ym;
  return `${y}년 ${Number(m)}월`;
}

function niceYMax(max: number) {
  if (max <= 0) return 5;
  const pow10 = 10 ** Math.floor(Math.log10(max));
  const n = max / pow10;
  const ceil = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return ceil * pow10;
}

function yTickValues(yMax: number) {
  const step = yMax / 4;
  return [0, step, step * 2, step * 3, yMax].map((v) => Math.round(v));
}

function xLabelIndices(len: number) {
  if (len <= 0) return [];
  if (len === 1) return [0];
  const want = [0, Math.floor(len / 4), Math.floor(len / 2), Math.floor((len * 3) / 4), len - 1];
  return [...new Set(want)].sort((a, b) => a - b);
}

function DailyLineChartBlock({
  title,
  rows,
  strokeVar,
  showVisitorBreakdown = false,
}: {
  title: string;
  rows: DailyRow[];
  strokeVar: string;
  showVisitorBreakdown?: boolean;
}) {
  const [hoveredRow, setHoveredRow] = useState<DailyRow | null>(null);
  const { w, h, padL, padR, padT, padB } = LINE_CHART;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const counts = rows.map((r) => r.count);
  const maxC = counts.length ? Math.max(...counts, 0) : 0;
  const yMax = niceYMax(Math.max(maxC, 1));
  const yTicks = yTickValues(yMax);
  const n = rows.length;
  const labels = xLabelIndices(n);

  let linePoints = "";
  if (n > 1) {
    linePoints = counts
      .map((c, i) => {
        const x = (i / (n - 1)) * innerW;
        const y = innerH - (c / yMax) * innerH;
        return `${x},${y}`;
      })
      .join(" ");
  }

  return (
    <section className="relative rounded-lg border border-border-default bg-surface p-4 shadow-card">
      <h2 className="text-sm font-semibold text-fg">{title}</h2>
      {showVisitorBreakdown && hoveredRow ? (
        <div className="pointer-events-none absolute right-4 top-10 z-10 rounded-md border border-border-strong bg-surface px-3 py-2 text-[11px] shadow-xl">
          <p className="font-semibold text-fg">{hoveredRow.date}</p>
          <p className="mt-1 text-fg-muted">전체 {hoveredRow.count}</p>
          <p className="text-success">인간 추정 {hoveredRow.human ?? 0}</p>
          <p className="text-danger">봇 추정 {hoveredRow.bot ?? 0}</p>
          <p className="text-warning">미분류 {hoveredRow.unknown ?? 0}</p>
        </div>
      ) : null}
      <div className="mt-3 w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="min-w-[300px] w-full"
          role="img"
          aria-label={title}
        >
          <text x={padL + innerW / 2} y={h - 10} textAnchor="middle" className="fill-fg-subtle" style={{ fontSize: "11px" }}>
            날짜
          </text>
          <text
            x={10}
            y={padT + innerH / 2}
            textAnchor="middle"
            className="fill-fg-subtle"
            style={{ fontSize: "11px" }}
            transform={`rotate(-90 10 ${padT + innerH / 2})`}
          >
            인원
          </text>

          {yTicks.map((tick, ti) => {
            const y = padT + innerH - (tick / yMax) * innerH;
            return (
              <g key={`${tick}-${ti}`}>
                <line
                  x1={padL}
                  y1={y}
                  x2={padL + innerW}
                  y2={y}
                  className="stroke-border-default"
                  strokeOpacity="0.4"
                  strokeDasharray="4 3"
                />
                <text x={padL - 6} y={y + 4} textAnchor="end" className="fill-fg-muted" style={{ fontSize: "10px" }}>
                  {tick}
                </text>
              </g>
            );
          })}

          <line
            x1={padL}
            y1={padT + innerH}
            x2={padL + innerW}
            y2={padT + innerH}
            className="stroke-border-strong"
            strokeWidth="1"
          />
          <line x1={padL} y1={padT} x2={padL} y2={padT + innerH} className="stroke-border-strong" strokeWidth="1" />

          {n === 0 ? (
            <text x={w / 2} y={h / 2} textAnchor="middle" className="fill-fg-subtle" style={{ fontSize: "12px" }}>
              데이터 없음
            </text>
          ) : null}

          {n === 1 ? (
            <circle
              cx={padL + innerW / 2}
              cy={padT + innerH - (counts[0]! / yMax) * innerH}
              r="5"
              style={{ fill: `var(${strokeVar})` }}
            />
          ) : null}

          {n > 1 ? (
            <polyline
              fill="none"
              style={{ stroke: `var(${strokeVar})` }}
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
              transform={`translate(${padL},${padT})`}
              points={linePoints}
            />
          ) : null}

          {showVisitorBreakdown &&
            n > 0 &&
            rows.map((row, idx) => {
              const x = n === 1 ? padL + innerW / 2 : padL + (idx / (n - 1)) * innerW;
              const y = padT + innerH - (row.count / yMax) * innerH;
              return (
                <circle
                  key={`hover-${row.date}`}
                  cx={x}
                  cy={y}
                  r="8"
                  fill="transparent"
                  stroke="transparent"
                  onMouseEnter={() => setHoveredRow(row)}
                  onMouseLeave={() => setHoveredRow(null)}
                />
              );
            })}

          {n > 0 &&
            labels.map((idx) => {
              const x =
                n === 1 ? padL + innerW / 2 : padL + (idx / (n - 1)) * innerW;
              const d = rows[idx]?.date ?? "";
              const short = d.length >= 10 ? `${d.slice(5, 7)}/${d.slice(8, 10)}` : d;
              return (
                <text
                  key={idx}
                  x={x}
                  y={h - 26}
                  textAnchor="middle"
                  className="fill-fg-muted"
                  style={{ fontSize: n > 22 ? "7px" : "9px" }}
                  transform={n > 20 ? `rotate(-40 ${x} ${h - 26})` : undefined}
                >
                  {short}
                </text>
              );
            })}
        </svg>
      </div>
    </section>
  );
}

function MonthlyGridBlock({
  title,
  rows,
  showVisitorBreakdown = false,
}: {
  title: string;
  rows: MonthlyRow[];
  showVisitorBreakdown?: boolean;
}) {
  const [hoveredRow, setHoveredRow] = useState<MonthlyRow | null>(null);
  const list = rows.slice(-12);
  const periodStart = list[0]?.month;
  const periodEnd = list[list.length - 1]?.month;

  return (
    <section className="relative rounded-lg border border-border-default bg-surface p-4 shadow-card">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-fg">{title}</h2>
        {periodStart && periodEnd ? (
          <p className="text-[11px] text-fg-subtle">
            기간 {periodStart} ~ {periodEnd} ({list.length}개월)
          </p>
        ) : null}
      </div>
      {showVisitorBreakdown && hoveredRow ? (
        <div className="pointer-events-none absolute right-4 top-10 z-10 rounded-md border border-border-strong bg-surface px-3 py-2 text-[11px] shadow-xl">
          <p className="font-semibold text-fg">{formatMonthLabel(hoveredRow.month)}</p>
          <p className="mt-1 text-fg-muted">전체 {hoveredRow.count}</p>
          <p className="text-success">인간 추정 {hoveredRow.human ?? 0}</p>
          <p className="text-danger">봇 추정 {hoveredRow.bot ?? 0}</p>
          <p className="text-warning">미분류 {hoveredRow.unknown ?? 0}</p>
        </div>
      ) : null}
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {list.map((row) => (
          <div
            key={row.month}
            className="rounded border border-border-default bg-surface-2 px-2 py-2 hover:bg-surface-hover"
            onMouseEnter={() => setHoveredRow(row)}
            onMouseLeave={() => setHoveredRow(null)}
          >
            <p className="text-[10px] text-fg-subtle">{formatMonthLabel(row.month)}</p>
            <p className="mt-0.5 font-mono text-[11px] text-fg-muted">{row.month}</p>
            <p className="mt-1 text-sm font-semibold text-fg">{row.count}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

const ACCESS_TOKEN_KEY = process.env.NEXT_PUBLIC_AUTH_TOKEN_KEY;
const AUTH_USER_KEY = process.env.NEXT_PUBLIC_AUTH_USER_KEY;
const subscribeNoop = () => () => {};

export default function AdminDashboardPage() {
  const isHydrated = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [statsError, setStatsError] = useState("");

  const auth = (() => {
    if (!isHydrated || !isApiConfigured() || !ACCESS_TOKEN_KEY || !AUTH_USER_KEY) {
      return { token: null as string | null, user: null as AuthUser | null };
    }
    const token = localStorage.getItem(ACCESS_TOKEN_KEY);
    const raw = localStorage.getItem(AUTH_USER_KEY);
    if (!token || !raw) return { token: null, user: null };
    try {
      return { token, user: JSON.parse(raw) as AuthUser };
    } catch {
      return { token: null, user: null };
    }
  })();
  const authRole = auth.user?.role ?? null;

  useEffect(() => {
    if (!isApiConfigured() || !auth.token || authRole !== "admin") return;
    setLoadingStats(true);
    setStatsError("");
    void (async () => {
      try {
        const data = await adminApi.getOverview();
        setOverview(data);
      } catch (err) {
        setStatsError(getApiErrorMessage(err, "통계를 불러오지 못했습니다."));
        setOverview(null);
      } finally {
        setLoadingStats(false);
      }
    })();
  }, [auth.token, authRole]);

  if (!isHydrated) {
    return <main className="flex flex-1 items-center justify-center bg-canvas text-fg-muted">확인 중...</main>;
  }

  if (!isApiConfigured() || !ACCESS_TOKEN_KEY || !AUTH_USER_KEY) {
    return (
      <main className="flex flex-1 items-center justify-center bg-canvas text-fg-muted">
        환경변수 설정을 확인해주세요.
      </main>
    );
  }

  if (!auth.token || !auth.user || auth.user.role !== "admin") {
    return (
      <main className="flex flex-1 items-center justify-center bg-canvas px-4">
        <div className="w-full max-w-md rounded-lg border border-border-default bg-surface p-6 text-center shadow-card">
          <h1 className="text-lg font-semibold text-fg">Admin 접근 제한</h1>
          <p className="mt-2 text-sm text-fg-muted">관리자 계정으로 로그인해야 합니다.</p>
          <div className="mt-4 flex items-center justify-center gap-3">
            <Link href="/login" className="rounded-md border border-border-strong px-3 py-1.5 text-sm text-fg hover:bg-surface-hover">
              로그인
            </Link>
            <Link href="/" className="text-sm text-primary-text hover:underline">
              메인으로
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex flex-1 bg-canvas text-fg">
      <aside className="hidden w-60 shrink-0 border-r border-border-default bg-surface p-4 md:block">
        <h1 className="text-base font-semibold text-fg">Admin Dashboard</h1>
        <div className="mt-5 flex flex-col gap-2">
          <Link href="/admin" className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-fg">
            통계
          </Link>
          <Link href="/admin/notice" className="rounded-lg border border-border-default px-3 py-2 text-sm text-fg hover:bg-surface-hover">
            공지
          </Link>
          <Link href="/admin/workbook" className="rounded-lg border border-border-default px-3 py-2 text-sm text-fg hover:bg-surface-hover">
            문제집
          </Link>
        </div>
      </aside>

      <div className="flex w-full flex-col md:hidden">
        <nav className="flex border-b border-border-default bg-surface">
          <Link href="/admin" className="flex-1 border-b-2 border-primary bg-primary/10 px-4 py-3 text-center text-sm font-medium text-primary-text">
            통계
          </Link>
          <Link href="/admin/notice" className="flex-1 px-4 py-3 text-center text-sm text-fg-muted hover:bg-surface-hover">
            공지
          </Link>
          <Link href="/admin/workbook" className="flex-1 px-4 py-3 text-center text-sm text-fg-muted hover:bg-surface-hover">
            문제집
          </Link>
        </nav>
      </div>

      <section className="flex-1 p-4 md:p-6">
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <article className="rounded-lg border border-border-default bg-surface p-4 shadow-card">
              <p className="text-xs text-fg-muted">총 가입자수</p>
              <p className="mt-2 text-2xl font-semibold text-fg">{overview?.totalUsers ?? "-"}</p>
            </article>
            <article className="rounded-lg border border-border-default bg-surface p-4 shadow-card">
              <p className="text-xs text-fg-muted">오늘 접속자수</p>
              <p className="mt-2 text-2xl font-semibold text-fg">
                {overview?.todayVisitors ?? "-"}
              </p>
            </article>
            <article className="rounded-lg border border-border-default bg-surface p-4 shadow-card">
              <p className="text-xs text-fg-muted">최근 일자별 가입자(30일)</p>
              <p className="mt-2 text-2xl font-semibold text-fg">
                {overview?.dailySignups?.reduce((acc, cur) => acc + cur.count, 0) ?? "-"}
              </p>
            </article>
            <article className="rounded-lg border border-border-default bg-surface p-4 shadow-card">
              <p className="text-xs text-fg-muted">최근 월자별 가입자(12개월)</p>
              <p className="mt-2 text-2xl font-semibold text-fg">
                {overview?.monthlySignups?.reduce((acc, cur) => acc + cur.count, 0) ?? "-"}
              </p>
            </article>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <DailyLineChartBlock
              title="일자별 접속자수 (최근 30일)"
              rows={overview?.dailyVisitors ?? []}
              strokeVar="--ai"
              showVisitorBreakdown
            />
            <MonthlyGridBlock
              title="월자별 접속자수 (최근 12개월)"
              rows={overview?.monthlyVisitors ?? []}
              showVisitorBreakdown
            />
            <DailyLineChartBlock
              title="일자별 가입자수 (최근 30일)"
              rows={overview?.dailySignups ?? []}
              strokeVar="--success"
            />
            <MonthlyGridBlock title="월자별 가입자수 (최근 12개월)" rows={overview?.monthlySignups ?? []} />
          </div>
          {loadingStats ? <p className="text-sm text-fg-muted">통계 불러오는 중...</p> : null}
          {statsError ? <p className="text-sm text-danger">{statsError}</p> : null}
        </div>
      </section>
    </main>
  );
}
