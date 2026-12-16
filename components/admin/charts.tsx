"use client";

import { useState } from "react";
import type { AdminOverview } from "@/lib/api";

type DailyRow = AdminOverview["dailyVisitors"][number];
type MonthlyRow = AdminOverview["monthlyVisitors"][number];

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

export function DailyLineChartBlock({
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
        <div className="pointer-events-none absolute right-4 top-10 z-10 rounded-md border border-border-strong bg-surface px-3 py-2 text-xs shadow-xl">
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
                  tabIndex={0}
                  role="button"
                  aria-label={`${row.date} 방문 상세`}
                  onMouseEnter={() => setHoveredRow(row)}
                  onMouseLeave={(event) => {
                    if (document.activeElement !== event.currentTarget) setHoveredRow(null);
                  }}
                  onFocus={() => setHoveredRow(row)}
                  onBlur={() => setHoveredRow(null)}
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

export function MonthlyGridBlock({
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
          <p className="text-xs text-fg-subtle">
            기간 {periodStart} ~ {periodEnd} ({list.length}개월)
          </p>
        ) : null}
      </div>
      {showVisitorBreakdown && hoveredRow ? (
        <div className="pointer-events-none absolute right-4 top-10 z-10 rounded-md border border-border-strong bg-surface px-3 py-2 text-xs shadow-xl">
          <p className="font-semibold text-fg">{formatMonthLabel(hoveredRow.month)}</p>
          <p className="mt-1 text-fg-muted">전체 {hoveredRow.count}</p>
          <p className="text-success">인간 추정 {hoveredRow.human ?? 0}</p>
          <p className="text-danger">봇 추정 {hoveredRow.bot ?? 0}</p>
          <p className="text-warning">미분류 {hoveredRow.unknown ?? 0}</p>
        </div>
      ) : null}
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {list.map((row) => (
          <button
            key={row.month}
            type="button"
            className="rounded border border-border-default bg-surface-2 px-2 py-2 text-left hover:bg-surface-hover focus-visible:border-primary"
            aria-label={`${formatMonthLabel(row.month)} 방문 상세`}
            onMouseEnter={() => setHoveredRow(row)}
            onMouseLeave={(event) => {
              if (document.activeElement !== event.currentTarget) setHoveredRow(null);
            }}
            onFocus={() => setHoveredRow(row)}
            onBlur={() => setHoveredRow(null)}
          >
            <p className="text-xs text-fg-subtle">{formatMonthLabel(row.month)}</p>
            <p className="mt-0.5 font-mono text-xs text-fg-muted">{row.month}</p>
            <p className="mt-1 text-sm font-semibold text-fg">{row.count}</p>
          </button>
        ))}
      </div>
    </section>
  );
}

