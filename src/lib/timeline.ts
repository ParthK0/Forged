export interface DailyTimeDataPoint {
  date: string; // YYYY-MM-DD
  displayDate: string; // e.g. "Aug 1", "Aug 2"
  dayNum: number;
  totalMinutes: number;
  hours: number;
  formattedTime: string;
  habitsCount: number;
  breakdown: {
    taskId: string;
    title: string;
    lifeArea: string;
    minutes: number;
    color?: string;
  }[];
}

export interface TimelineSummary {
  totalMinutes: number;
  totalHours: string;
  totalDays: number;
  activeDaysCount: number;
  averageDailyMinutes: number;
  peakDay: {
    date: string;
    displayDate: string;
    minutes: number;
    formattedTime: string;
  } | null;
  byLifeArea: Record<string, { minutes: number; hours: string; percentage: number }>;
}

const MONTH_NAMES_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * Format minutes into readable string e.g. "2h 15m" or "45m"
 */
export function formatMinutes(minutes: number): string {
  if (minutes <= 0) return "0m";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

/**
 * Format YYYY-MM-DD into short display date e.g. "Aug 1"
 */
export function formatDisplayDate(dateStr: string): string {
  const [yearStr, monthStr, dayStr] = dateStr.split("-");
  const monthIdx = parseInt(monthStr, 10) - 1;
  const day = parseInt(dayStr, 10);
  const monthName = MONTH_NAMES_SHORT[monthIdx] || monthStr;
  return `${monthName} ${day}`;
}

/**
 * Generate an array of all consecutive calendar date strings between start and end (inclusive).
 */
export function generateDateRange(startDateStr: string, endDateStr: string): string[] {
  const dates: string[] = [];
  const start = new Date(startDateStr);
  const end = new Date(endDateStr);

  if (isNaN(start.getTime()) || isNaN(end.getTime()) || start > end) {
    return [startDateStr];
  }

  const current = new Date(start);
  while (current <= end) {
    const y = current.getFullYear();
    const m = String(current.getMonth() + 1).padStart(2, "0");
    const d = String(current.getDate()).padStart(2, "0");
    dates.push(`${y}-${m}-${d}`);
    current.setDate(current.getDate() + 1);
  }

  return dates;
}

/**
 * Aggregate daily habit logs into a complete continuous timeline with stats summary.
 */
export function buildTimelineSeries(
  startDateStr: string,
  endDateStr: string,
  rawLogs: { taskId: string; title: string; lifeArea: string; date: string; minutes: number }[],
  areaColors: Record<string, string> = {}
): { timeline: DailyTimeDataPoint[]; summary: TimelineSummary } {
  const dateRange = generateDateRange(startDateStr, endDateStr);

  // Group logs by date
  const logsByDate: Record<string, typeof rawLogs> = {};
  rawLogs.forEach((log) => {
    if (!logsByDate[log.date]) {
      logsByDate[log.date] = [];
    }
    logsByDate[log.date].push(log);
  });

  let grandTotalMinutes = 0;
  let activeDaysCount = 0;
  let peakDay: DailyTimeDataPoint | null = null;
  const areaTotals: Record<string, number> = {};
  const timeline: DailyTimeDataPoint[] = [];

  for (let idx = 0; idx < dateRange.length; idx++) {
    const dateStr = dateRange[idx];
    const dayLogs = logsByDate[dateStr] || [];
    let dayTotal = 0;
    const breakdown: DailyTimeDataPoint["breakdown"] = [];

    dayLogs.forEach((l) => {
      dayTotal += l.minutes;
      grandTotalMinutes += l.minutes;
      areaTotals[l.lifeArea] = (areaTotals[l.lifeArea] || 0) + l.minutes;

      breakdown.push({
        taskId: l.taskId,
        title: l.title,
        lifeArea: l.lifeArea,
        minutes: l.minutes,
        color: areaColors[l.lifeArea] || "#4d8eff",
      });
    });

    if (dayTotal > 0) {
      activeDaysCount++;
    }

    const point: DailyTimeDataPoint = {
      date: dateStr,
      displayDate: formatDisplayDate(dateStr),
      dayNum: idx + 1,
      totalMinutes: dayTotal,
      hours: Number((dayTotal / 60).toFixed(2)),
      formattedTime: formatMinutes(dayTotal),
      habitsCount: dayLogs.length,
      breakdown,
    };

    if (!peakDay || point.totalMinutes > peakDay.totalMinutes) {
      if (point.totalMinutes > 0) {
        peakDay = point;
      }
    }

    timeline.push(point);
  }

  const totalDays = dateRange.length;
  const averageDailyMinutes = totalDays > 0 ? Math.round(grandTotalMinutes / totalDays) : 0;

  const byLifeArea: TimelineSummary["byLifeArea"] = {};
  Object.entries(areaTotals).forEach(([area, mins]) => {
    byLifeArea[area] = {
      minutes: mins,
      hours: (mins / 60).toFixed(1),
      percentage: grandTotalMinutes > 0 ? Math.round((mins / grandTotalMinutes) * 100) : 0,
    };
  });

  const peakDaySummary = peakDay !== null
    ? {
        date: (peakDay as DailyTimeDataPoint).date,
        displayDate: (peakDay as DailyTimeDataPoint).displayDate,
        minutes: (peakDay as DailyTimeDataPoint).totalMinutes,
        formattedTime: (peakDay as DailyTimeDataPoint).formattedTime,
      }
    : null;

  const summary: TimelineSummary = {
    totalMinutes: grandTotalMinutes,
    totalHours: (grandTotalMinutes / 60).toFixed(1),
    totalDays,
    activeDaysCount,
    averageDailyMinutes,
    peakDay: peakDaySummary,
    byLifeArea,
  };

  return { timeline, summary };
}
