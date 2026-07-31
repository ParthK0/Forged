"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState, useMemo } from "react";
import {
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Clock,
  Calendar,
  CheckCircle2,
  Zap,
  Award,
  Timer,
  BarChart3,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { soundManager } from "@/lib/sounds";
import { TaskRecord } from "@/lib/task-tree";

const AREA_COLORS: Record<string, string> = {
  coding: "#4ae176",
  fitness: "#ffb3ad",
  learning: "#4d8eff",
  career: "#8b5cf6",
  finance: "#10b981",
  social: "#ec4899",
  health: "#14b8a6",
  creative: "#f59e0b",
};

const MONTH_NAMES_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH_NAMES_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export default function AnalyticsPage() {
  const [monthlyTasks, setMonthlyTasks] = useState<TaskRecord[]>([]);
  const [completionMap, setCompletionMap] = useState<Record<string, string[]>>({});
  const [timeLogMap, setTimeLogMap] = useState<Record<string, Record<string, number>>>({});
  const [loading, setLoading] = useState(true);

  // Selected Month (YYYY-MM)
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });

  // Generate EXACTLY 5 tabs centered around selectedMonth (2 past, selected in center, 2 future)
  const monthTabs = useMemo(() => {
    const tabs: string[] = [];
    const [y, m] = selectedMonth.split("-").map(Number);
    for (let i = -2; i <= 2; i++) {
      const d = new Date(y, m - 1 + i, 1);
      const yearStr = d.getFullYear();
      const monthStr = String(d.getMonth() + 1).padStart(2, "0");
      tabs.push(`${yearStr}-${monthStr}`);
    }
    return tabs;
  }, [selectedMonth]);

  const navigateMonth = (offset: number) => {
    const [y, m] = selectedMonth.split("-").map(Number);
    const d = new Date(y, m - 1 + offset, 1);
    const yearStr = d.getFullYear();
    const monthStr = String(d.getMonth() + 1).padStart(2, "0");
    setSelectedMonth(`${yearStr}-${monthStr}`);
  };

  const loadAnalyticsData = async (month: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/tasks/monthly-grid?month=${month}`);
      const data = await res.json();
      if (data.tasks) setMonthlyTasks(data.tasks);
      if (data.completions) setCompletionMap(data.completions);
      if (data.timeLogs) setTimeLogMap(data.timeLogs);
    } catch (err) {
      console.error("Analytics fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalyticsData(selectedMonth);
  }, [selectedMonth]);

  // Parse Month Labels
  const [yearStr, monthStr] = selectedMonth.split("-");
  const year = parseInt(yearStr);
  const monthIdx = parseInt(monthStr) - 1;
  const monthLabel = `${MONTH_NAMES_LONG[monthIdx]} ${year}`;
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();

  const nowObj = new Date();
  const currentMonthStr = `${nowObj.getFullYear()}-${String(nowObj.getMonth() + 1).padStart(2, "0")}`;

  // Process Per-Habit Time Statistics
  const habitStats = useMemo(() => {
    return monthlyTasks.map((task) => {
      const taskColor = AREA_COLORS[task.lifeArea] || "#4d8eff";
      const logs = timeLogMap[task.id] || {};
      const completions = completionMap[task.id] || [];
      const logValues = Object.values(logs);
      const totalMinutes = logValues.reduce((sum, m) => sum + m, 0);
      const loggedDays = logValues.filter((m) => m > 0).length;
      const completedDays = completions.length;
      const avgMinutes = loggedDays > 0 ? Math.round(totalMinutes / loggedDays) : 0;
      const bestMinutes = logValues.length > 0 ? Math.max(...logValues) : 0;

      return {
        task,
        taskColor,
        totalMinutes,
        loggedDays,
        completedDays,
        avgMinutes,
        bestMinutes,
      };
    });
  }, [monthlyTasks, timeLogMap, completionMap]);

  const maxTotalMinutes = Math.max(...habitStats.map((h) => h.totalMinutes), 1);
  const grandTotalMinutes = habitStats.reduce((sum, h) => sum + h.totalMinutes, 0);
  const habitsWithTime = habitStats.filter((h) => h.totalMinutes > 0).length;
  const grandBestSession = Math.max(...habitStats.map((h) => h.bestMinutes), 0);

  // Formatting minutes helper
  const fmtMins = (m: number) => {
    if (m === 0) return "--";
    const h = Math.floor(m / 60);
    const min = m % 60;
    return h > 0 ? `${h}h ${min > 0 ? `${min}m` : ""}`.trim() : `${min}m`;
  };

  // Daily Time Bar Chart Data (Days 1 to DaysInMonth)
  const dailyTimeChartData = useMemo(() => {
    return Array.from({ length: daysInMonth }).map((_, i) => {
      const dayNum = i + 1;
      const dayStr = `${selectedMonth}-${String(dayNum).padStart(2, "0")}`;

      let dayTotalMins = 0;
      Object.values(timeLogMap).forEach((logs) => {
        if (logs[dayStr]) {
          dayTotalMins += logs[dayStr];
        }
      });

      return {
        day: `${dayNum}`,
        minutes: dayTotalMins,
        hours: (dayTotalMins / 60).toFixed(1),
      };
    });
  }, [selectedMonth, daysInMonth, timeLogMap]);

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: "2rem" }}>
        <h2 style={{ fontSize: "1.85rem", fontWeight: 900, letterSpacing: "-0.03em" }}>
          Time Investment Analytics
        </h2>
        <p style={{ color: "var(--text-secondary)", marginTop: "0.2rem", fontSize: "0.95rem" }}>
          Track daily time spent per habit, session records, and monthly time distribution
        </p>
      </div>

      {/* Month Selection Bar (Exactly 5 Months Window) */}
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1.5rem" }}>
        <button
          onClick={() => {
            soundManager.playClick();
            navigateMonth(-1);
          }}
          style={{
            padding: "0.55rem 0.75rem",
            borderRadius: "10px",
            backgroundColor: "var(--bg-card)",
            border: "1px solid var(--border-subtle)",
            color: "var(--text-secondary)",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "0.25rem",
          }}
        >
          <ChevronLeft size={16} />
          <span style={{ fontSize: "0.8rem", fontWeight: 700 }}>Prev</span>
        </button>

        <div style={{ display: "flex", gap: "0.5rem", flex: 1 }}>
          {monthTabs.map((mStr) => {
            const [y, m] = mStr.split("-").map(Number);
            const label = `${MONTH_NAMES_SHORT[m - 1]} ${y}`;
            const isActive = mStr === selectedMonth;
            const isCurrent = mStr === currentMonthStr;
            const isFuture = mStr > currentMonthStr;

            return (
              <button
                key={mStr}
                onClick={() => {
                  soundManager.playClick();
                  setSelectedMonth(mStr);
                }}
                style={{
                  flex: 1,
                  padding: "0.6rem 0.5rem",
                  borderRadius: "10px",
                  fontSize: "0.85rem",
                  fontWeight: isActive ? 900 : 700,
                  backgroundColor: isActive
                    ? "var(--accent-blue)"
                    : isCurrent
                    ? "rgba(77, 142, 255, 0.12)"
                    : "var(--bg-card)",
                  color: isActive ? "#000" : isCurrent ? "var(--accent-blue)" : "var(--text-secondary)",
                  border: isActive
                    ? "none"
                    : isCurrent
                    ? "1px solid rgba(77, 142, 255, 0.3)"
                    : "1px solid var(--border-subtle)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "0.35rem",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                }}
              >
                <span>{label}</span>
                {isCurrent && (
                  <span
                    style={{
                      fontSize: "0.6rem",
                      fontWeight: 800,
                      padding: "0.05rem 0.3rem",
                      borderRadius: "4px",
                      backgroundColor: "rgba(74, 225, 118, 0.25)",
                      color: "var(--accent-green)",
                    }}
                  >
                    NOW
                  </span>
                )}
                {isFuture && !isActive && (
                  <span style={{ fontSize: "0.65rem", color: "var(--text-muted)", opacity: 0.6 }}>
                    •
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <button
          onClick={() => {
            soundManager.playClick();
            navigateMonth(1);
          }}
          style={{
            padding: "0.55rem 0.75rem",
            borderRadius: "10px",
            backgroundColor: "var(--bg-card)",
            border: "1px solid var(--border-subtle)",
            color: "var(--text-secondary)",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "0.25rem",
          }}
        >
          <span style={{ fontSize: "0.8rem", fontWeight: 700 }}>Next</span>
          <ChevronRight size={16} />
        </button>
      </div>

      {loading ? (
        <div style={{ padding: "3rem 0", textAlign: "center", color: "var(--text-muted)", fontSize: "0.9rem" }}>
          Loading time analytics for {monthLabel}...
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          {/* Bento Stat Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "1.25rem" }}>
            {/* Stat 1: Total Time */}
            <div
              style={{
                backgroundColor: "var(--bg-card)",
                borderRadius: "16px",
                padding: "1.25rem 1.5rem",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem", color: "var(--text-muted)", fontSize: "0.75rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                <Clock size={16} style={{ color: "var(--accent-blue)" }} /> Total Time Logged
              </div>
              <div style={{ fontSize: "1.8rem", fontWeight: 900, color: "var(--accent-blue)", marginTop: "0.4rem", lineHeight: 1 }}>
                {fmtMins(grandTotalMinutes)}
              </div>
              <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "0.35rem" }}>
                Logged in {monthLabel}
              </div>
            </div>

            {/* Stat 2: Active Habits Logged */}
            <div
              style={{
                backgroundColor: "var(--bg-card)",
                borderRadius: "16px",
                padding: "1.25rem 1.5rem",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--text-muted)", fontSize: "0.75rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                <CheckCircle2 size={16} style={{ color: "var(--accent-green)" }} /> Active Habits Logged
              </div>
              <div style={{ fontSize: "1.8rem", fontWeight: 900, color: "var(--accent-green)", marginTop: "0.4rem", lineHeight: 1 }}>
                {habitsWithTime} / {monthlyTasks.length}
              </div>
              <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "0.35rem" }}>
                Habits with time entries
              </div>
            </div>

            {/* Stat 3: Best Session */}
            <div
              style={{
                backgroundColor: "var(--bg-card)",
                borderRadius: "16px",
                padding: "1.25rem 1.5rem",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--text-muted)", fontSize: "0.75rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                <Award size={16} style={{ color: "var(--accent-purple)" }} /> Peak Session Record
              </div>
              <div style={{ fontSize: "1.8rem", fontWeight: 900, color: "var(--accent-purple)", marginTop: "0.4rem", lineHeight: 1 }}>
                {fmtMins(grandBestSession)}
              </div>
              <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "0.35rem" }}>
                Single longest daily log
              </div>
            </div>

            {/* Stat 4: Average Daily Session */}
            <div
              style={{
                backgroundColor: "var(--bg-card)",
                borderRadius: "16px",
                padding: "1.25rem 1.5rem",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--text-muted)", fontSize: "0.75rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                <Timer size={16} style={{ color: "var(--accent-red)" }} /> Daily Avg Investment
              </div>
              <div style={{ fontSize: "1.8rem", fontWeight: 900, color: "var(--accent-red)", marginTop: "0.4rem", lineHeight: 1 }}>
                {fmtMins(daysInMonth > 0 ? Math.round(grandTotalMinutes / daysInMonth) : 0)}
              </div>
              <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "0.35rem" }}>
                Average across {daysInMonth} days
              </div>
            </div>
          </div>

          {/* Daily Time Trend Bar Chart */}
          <div
            style={{
              backgroundColor: "var(--bg-card)",
              borderRadius: "16px",
              padding: "1.5rem",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <BarChart3 size={18} style={{ color: "var(--accent-blue)" }} />
                <h3 style={{ fontSize: "1rem", fontWeight: 800 }}>Daily Time Logged (Minutes)</h3>
              </div>
              <span style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 600 }}>
                {monthLabel} (Days 1–{daysInMonth})
              </span>
            </div>

            <div style={{ height: 220, width: "100%" }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyTimeChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#272a31" vertical={false} />
                  <XAxis dataKey="day" stroke="#8c909f" fontSize={11} tickLine={false} />
                  <YAxis stroke="#8c909f" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#191b23",
                      borderColor: "#424754",
                      borderRadius: "8px",
                      color: "#e1e2ec",
                      fontSize: "12px",
                    }}
                    formatter={(value: any) => [`${value} minutes (${(Number(value) / 60).toFixed(1)} hrs)`, "Time Logged"]}
                  />
                  <Bar dataKey="minutes" fill="var(--accent-blue)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Detailed Per-Habit Time Investment Section (Shifted from monthly-plan) */}
          <div
            style={{
              backgroundColor: "var(--bg-card)",
              borderRadius: "16px",
              border: "1px solid var(--border-subtle)",
              padding: "1.5rem",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <TrendingUp size={18} style={{ color: "var(--accent-blue)" }} />
                <h3 style={{ fontSize: "1rem", fontWeight: 800 }}>Per-Habit Time Investment Breakdown</h3>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 600 }}>({monthLabel})</span>
              </div>
              <div
                style={{
                  fontSize: "0.85rem",
                  fontWeight: 800,
                  color: "var(--accent-blue)",
                  backgroundColor: "rgba(77, 142, 255, 0.1)",
                  border: "1px solid rgba(77, 142, 255, 0.25)",
                  padding: "0.3rem 0.75rem",
                  borderRadius: "8px",
                }}
              >
                {fmtMins(grandTotalMinutes)} total
              </div>
            </div>

            {monthlyTasks.length === 0 ? (
              <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", textAlign: "center", padding: "1.5rem 0" }}>
                No habits configured for {monthLabel}. Add habits in the Monthly Plan tab to start tracking!
              </p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
                {habitStats.map(({ task, taskColor, totalMinutes, completedDays, loggedDays, avgMinutes, bestMinutes }) => {
                  const sharePct = grandTotalMinutes > 0 ? Math.round((totalMinutes / grandTotalMinutes) * 100) : 0;
                  return (
                    <div key={task.id} style={{ backgroundColor: "var(--bg-primary)", borderRadius: "12px", padding: "1rem", border: "1px solid var(--border-subtle)" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                          <span style={{ width: "10px", height: "10px", borderRadius: "50%", backgroundColor: taskColor, flexShrink: 0 }} />
                          <span style={{ fontSize: "0.95rem", fontWeight: 800, color: "var(--text-primary)" }}>{task.title}</span>
                          <span
                            style={{
                              fontSize: "0.68rem",
                              fontWeight: 700,
                              color: taskColor,
                              backgroundColor: `${taskColor}15`,
                              border: `1px solid ${taskColor}40`,
                              padding: "0.1rem 0.45rem",
                              borderRadius: "4px",
                              textTransform: "capitalize",
                            }}
                          >
                            {task.lifeArea}
                          </span>
                        </div>

                        <div style={{ display: "flex", gap: "1.2rem", fontSize: "0.8rem", fontWeight: 700 }}>
                          <span style={{ color: "var(--text-muted)" }}>
                            Total: <span style={{ color: taskColor, fontWeight: 900 }}>{fmtMins(totalMinutes)}</span> ({sharePct}%)
                          </span>
                          <span style={{ color: "var(--text-muted)" }}>
                            Avg/day: <span style={{ color: taskColor }}>{fmtMins(avgMinutes)}</span>
                          </span>
                          <span style={{ color: "var(--text-muted)" }}>
                            Peak: <span style={{ color: taskColor }}>{fmtMins(bestMinutes)}</span>
                          </span>
                          <span style={{ color: "var(--text-muted)" }}>
                            Logged: <span style={{ color: taskColor }}>{loggedDays}/{completedDays} days</span>
                          </span>
                        </div>
                      </div>

                      {/* Bar graph */}
                      <div style={{ height: "10px", backgroundColor: "var(--bg-card-high)", borderRadius: "5px", overflow: "hidden" }}>
                        <div
                          style={{
                            height: "100%",
                            width: `${Math.round((totalMinutes / maxTotalMinutes) * 100)}%`,
                            backgroundColor: taskColor,
                            borderRadius: "5px",
                            transition: "width 0.4s ease",
                            minWidth: totalMinutes > 0 ? "5px" : "0",
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
