export type StudyDay = {
  date: string;
  count: number;
};

export type StudyCalendarMonth = {
  month: string;
  days: StudyDay[];
  totalCount: number;
  activeDays: number;
  currentStreak: number;
};

export type CalendarCell = {
  date: string;
  day: number;
  inMonth: boolean;
  count: number;
  tier: 0 | 1 | 2 | 3 | 4;
};

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

export function kstParts(now: Date): { year: number; month: number; day: number } {
  const shifted = new Date(now.getTime() + KST_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  };
}

export function kstTodayIso(now: Date = new Date()): string {
  const parts = kstParts(now);
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}`;
}

export function currentKstMonth(now: Date = new Date()): string {
  return kstTodayIso(now).slice(0, 7);
}

export function shiftMonth(month: string, delta: number): string {
  const [year, monthNumber] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, monthNumber - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}`;
}

export function canGoNextMonth(month: string, now: Date = new Date()): boolean {
  return month < currentKstMonth(now);
}

/** 푼 문제 수에 따른 색 단계. 0은 기록 없음입니다. */
export function intensityTier(count: number): 0 | 1 | 2 | 3 | 4 {
  if (!Number.isFinite(count) || count <= 0) return 0;
  if (count <= 2) return 1;
  if (count <= 5) return 2;
  if (count <= 10) return 3;
  return 4;
}

export function buildMonthGrid(month: string, days: StudyDay[]): CalendarCell[] {
  const [year, monthNumber] = month.split("-").map(Number);
  const first = new Date(Date.UTC(year, monthNumber - 1, 1));
  const startPad = first.getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const counts = new Map(days.map((day) => [day.date, day.count]));
  const cells: CalendarCell[] = [];
  for (let index = 0; index < startPad; index += 1) {
    cells.push({ date: "", day: 0, inMonth: false, count: 0, tier: 0 });
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = `${month}-${pad(day)}`;
    const count = counts.get(date) ?? 0;
    cells.push({ date, day, inMonth: true, count, tier: intensityTier(count) });
  }
  while (cells.length % 7 !== 0) {
    cells.push({ date: "", day: 0, inMonth: false, count: 0, tier: 0 });
  }
  return cells;
}

export function formatMonthTitle(month: string): string {
  const [year, monthNumber] = month.split("-");
  return `${year}년 ${Number(monthNumber)}월`;
}

export function formatStudyDetail(date: string, count: number): string {
  const [, month, day] = date.split("-");
  const label = `${Number(month)}월 ${Number(day)}일`;
  if (count > 0) return `${label} · ${count}문제 풀이`;
  return `${label} · 학습 기록 없음`;
}

export function streakCopy(streak: number): string {
  if (Number.isFinite(streak) && streak > 0) return `연속 ${Math.floor(streak)}일`;
  return "오늘 한 문제면 연속 학습이 시작됩니다";
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}
