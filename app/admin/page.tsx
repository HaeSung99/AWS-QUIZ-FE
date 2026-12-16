"use client";

import { DailyLineChartBlock, MonthlyGridBlock } from "@/components/admin/charts";
import { adminApi, getApiErrorMessage, isApiConfigured, type AdminOverview } from "@/lib/api";
import { useEffect, useState } from "react";

export default function AdminDashboardPage() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [statsError, setStatsError] = useState("");

  useEffect(() => {
    if (!isApiConfigured()) return;
    let cancelled = false;
    setLoadingStats(true);
    setStatsError("");
    void (async () => {
      try {
        const data = await adminApi.getOverview();
        if (!cancelled) setOverview(data);
      } catch (err) {
        if (!cancelled) {
          setStatsError(getApiErrorMessage(err, "통계를 불러오지 못했습니다."));
          setOverview(null);
        }
      } finally {
        if (!cancelled) setLoadingStats(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-lg border border-border-default bg-surface p-4 shadow-card">
          <p className="text-xs text-fg-muted">총 가입자수</p>
          <p className="mt-2 text-2xl font-semibold text-fg">{overview?.totalUsers ?? "-"}</p>
        </article>
        <article className="rounded-lg border border-border-default bg-surface p-4 shadow-card">
          <p className="text-xs text-fg-muted">오늘 접속자수</p>
          <p className="mt-2 text-2xl font-semibold text-fg">{overview?.todayVisitors ?? "-"}</p>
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
  );
}
