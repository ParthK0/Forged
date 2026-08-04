/**
 * Utility functions for Monthly Habit time logging and auto-zero defaulting.
 * After a day has completed (dateStr < todayStr), if a habit has not been marked
 * with a time log for that day, it is considered 0 minutes by default,
 * unless explicitly added or modified in the future.
 */

export interface HabitTimeResolution {
  minutes: number;
  isExplicit: boolean;
  isAutoZero: boolean;
}

export function resolveHabitTimeLog(
  taskId: string,
  dateStr: string,
  timeLogMap: Record<string, Record<string, number>>,
  todayStr: string,
  createdAt?: string | Date | null
): HabitTimeResolution {
  const taskLogs = timeLogMap[taskId];
  const explicitMinutes = taskLogs ? taskLogs[dateStr] : undefined;

  if (explicitMinutes !== undefined) {
    return {
      minutes: explicitMinutes,
      isExplicit: true,
      isAutoZero: explicitMinutes === 0,
    };
  }

  // Check if date is prior to task creation
  let createdDateStr = "";
  if (createdAt) {
    const cDate = new Date(createdAt);
    const cYear = cDate.getFullYear();
    const cMonth = String(cDate.getMonth() + 1).padStart(2, "0");
    const cDay = String(cDate.getDate()).padStart(2, "0");
    createdDateStr = `${cYear}-${cMonth}-${cDay}`;
  }

  const isPastDay = dateStr < todayStr;
  const isAfterCreation = !createdDateStr || dateStr >= createdDateStr;

  // After the day is completed and habit is not marked with time log -> consider it 0
  if (isPastDay && isAfterCreation) {
    return {
      minutes: 0,
      isExplicit: false,
      isAutoZero: true,
    };
  }

  return {
    minutes: 0,
    isExplicit: false,
    isAutoZero: false,
  };
}

export function computeMonthlyHabitStats(
  tasks: { id: string; createdAt?: string | Date | null; lifeArea: string }[],
  timeLogMap: Record<string, Record<string, number>>,
  selectedMonth: string, // YYYY-MM
  todayStr: string
) {
  const [yearStr, monthStr] = selectedMonth.split("-");
  const daysInMonth = new Date(parseInt(yearStr), parseInt(monthStr), 0).getDate();

  let totalLoggedMinutes = 0;
  let autoZeroCount = 0;

  tasks.forEach((t) => {
    let startDay = 1;
    if (t.createdAt) {
      const cDate = new Date(t.createdAt);
      const cYear = cDate.getFullYear();
      const cMonth = String(cDate.getMonth() + 1).padStart(2, "0");
      const cKey = `${cYear}-${cMonth}`;

      if (cKey === selectedMonth) {
        startDay = cDate.getDate();
      } else if (cKey > selectedMonth) {
        startDay = 999;
      }
    }

    for (let d = startDay; d <= daysInMonth; d++) {
      const dateStr = `${selectedMonth}-${String(d).padStart(2, "0")}`;
      const res = resolveHabitTimeLog(t.id, dateStr, timeLogMap, todayStr, t.createdAt);
      totalLoggedMinutes += res.minutes;
      if (res.isAutoZero) {
        autoZeroCount++;
      }
    }
  });

  return {
    totalLoggedMinutes,
    autoZeroCount,
  };
}
