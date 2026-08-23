"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState, useMemo } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Calendar,
  Percent,
  CheckCircle2,
  Edit3,
  Trash2,
  Lock,
  Activity,
  TrendingUp,
  FileText,
  Clock,
  Timer,
  BarChart2,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { soundManager } from "@/lib/sounds";
import { TaskRecord } from "@/lib/task-tree";
import { formatMinutes } from "@/lib/timeline";
import TaskFormModal from "@/components/tasks/TaskFormModal";
import ConfirmDialog from "@/components/ConfirmDialog";
import TimeLogSidebar from "@/components/TimeLogSidebar";
import NotesSidebar from "@/components/NotesSidebar";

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

export default function MonthlyPlanPage() {
  const [monthlyTasks, setMonthlyTasks] = useState<TaskRecord[]>([]);
  const [completionMap, setCompletionMap] = useState<Record<string, string[]>>({});
  const [timeLogMap, setTimeLogMap] = useState<Record<string, Record<string, number>>>({});
  const [stats, setStats] = useState({ overallPercent: 0, todayPercent: 0, totalTasks: 0, daysInMonth: 31, daysSoFar: 1 });
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Edit & Delete habit state
  const [editingHabit, setEditingHabit] = useState<TaskRecord | null>(null);
  const [habitToDelete, setHabitToDelete] = useState<TaskRecord | null>(null);

  // Time log sidebar state
  const [sidebarTask, setSidebarTask] = useState<{ task: TaskRecord; dateStr: string } | null>(null);

  // Notes sidebar drawer state
  const [isNotesOpen, setIsNotesOpen] = useState(false);

  // Selected Month (YYYY-MM) using local time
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

  const loadGrid = async (month: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/tasks/monthly-grid?month=${month}`);
      const data = await res.json();
      if (data.tasks) setMonthlyTasks(data.tasks);
      if (data.completions) setCompletionMap(data.completions);
      if (data.timeLogs) setTimeLogMap(data.timeLogs);
      if (data.stats) setStats(data.stats);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGrid(selectedMonth);
  }, [selectedMonth]);

  // Parse month locally
  const [yearStr, monthStr] = selectedMonth.split("-");
  const year = parseInt(yearStr);
  const monthIdx = parseInt(monthStr) - 1;
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();

  const nowObj = new Date();
  const todayStr = `${nowObj.getFullYear()}-${String(nowObj.getMonth() + 1).padStart(2, "0")}-${String(nowObj.getDate()).padStart(2, "0")}`;
  const currentMonthStr = `${nowObj.getFullYear()}-${String(nowObj.getMonth() + 1).padStart(2, "0")}`;

  const isFutureMonth = selectedMonth > currentMonthStr;
  const isCurrentMonth = selectedMonth === currentMonthStr;
  const monthLabel = `${MONTH_NAMES_LONG[monthIdx]} ${year}`;

  // Graph view mode: 'time' (Daily Time Spent Line Graph) or 'rate' (Activity Execution Rate %)
  const [graphTab, setGraphTab] = useState<"time" | "rate">("time");

  // Compute daily completion rates for the activity graph
  const dailyActivityData = useMemo(() => {
    return Array.from({ length: daysInMonth }).map((_, i) => {
      const dayNum = i + 1;
      const dayStr = `${selectedMonth}-${String(dayNum).padStart(2, "0")}`;
      const isFuture = dayStr > todayStr;
      const isToday = dayStr === todayStr;

      let completedCount = 0;
      let activeHabitsCount = 0;

      monthlyTasks.forEach((task) => {
        let startDay = 1;
        if (task.createdAt) {
          const cDate = new Date(task.createdAt);
          const cYear = cDate.getFullYear();
          const cMonth = String(cDate.getMonth() + 1).padStart(2, "0");
          const cKey = `${cYear}-${cMonth}`;

          if (cKey === selectedMonth) {
            startDay = cDate.getDate();
          } else if (cKey > selectedMonth) {
            startDay = 999;
          }
        }

        if (dayNum >= startDay) {
          activeHabitsCount++;
          const completions = completionMap[task.id] || [];
          if (completions.includes(dayStr)) {
            completedCount++;
          }
        }
      });

      const percentage = activeHabitsCount > 0 ? Math.round((completedCount / activeHabitsCount) * 100) : 0;

      return {
        dayNum,
        dayStr,
        completedCount,
        totalHabits: activeHabitsCount,
        percentage,
        isFuture,
        isToday,
      };
    });
  }, [monthlyTasks, completionMap, selectedMonth, daysInMonth, todayStr]);

  // Compute daily time spent data for the line graph
  const dailyTimeSpentData = useMemo(() => {
    let grandTotalMins = 0;
    let peakMinutes = 0;
    let peakDayNum = 1;
    let daysWithLogs = 0;

    const series = Array.from({ length: daysInMonth }).map((_, i) => {
      const dayNum = i + 1;
      const dayStr = `${selectedMonth}-${String(dayNum).padStart(2, "0")}`;
      const isFuture = dayStr > todayStr;
      const isToday = dayStr === todayStr;

      let totalMinutes = 0;
      const habitBreakdown: { title: string; lifeArea: string; minutes: number; color: string }[] = [];

      monthlyTasks.forEach((task) => {
        const mins = timeLogMap[task.id]?.[dayStr] || 0;
        if (mins > 0) {
          totalMinutes += mins;
          habitBreakdown.push({
            title: task.title,
            lifeArea: task.lifeArea,
            minutes: mins,
            color: AREA_COLORS[task.lifeArea] || "#4d8eff",
          });
        }
      });

      if (totalMinutes > 0) {
        daysWithLogs++;
        grandTotalMins += totalMinutes;
        if (totalMinutes > peakMinutes) {
          peakMinutes = totalMinutes;
          peakDayNum = dayNum;
        }
      }

      return {
        dayNum,
        day: `${dayNum}`,
        dayStr,
        minutes: totalMinutes,
        hours: Number((totalMinutes / 60).toFixed(1)),
        habitBreakdown,
        isFuture,
        isToday,
      };
    });

    const elapsedDays = isCurrentMonth ? Math.min(nowObj.getDate(), daysInMonth) : daysInMonth;
    const avgDailyMins = elapsedDays > 0 ? Math.round(grandTotalMins / elapsedDays) : 0;

    return {
      series,
      grandTotalMins,
      peakMinutes,
      peakDayNum,
      daysWithLogs,
      avgDailyMins,
    };
  }, [monthlyTasks, timeLogMap, selectedMonth, daysInMonth, todayStr, isCurrentMonth, nowObj]);

  const handleToggleCompletion = (taskId: string, dateStr: string) => {
    // Strictly lock future dates
    if (dateStr > todayStr) {
      soundManager.playError();
      return;
    }

    soundManager.playClick();
    const task = monthlyTasks.find((t) => t.id === taskId);
    if (task) setSidebarTask({ task, dateStr });
  };

  const handleLogTime = async (minutes: number) => {
    if (!sidebarTask) return;
    const { task, dateStr } = sidebarTask;

    // Optimistic update: mark completed
    setCompletionMap((prev) => ({
      ...prev,
      [task.id]: [...(prev[task.id] || []), dateStr],
    }));
    // Optimistic update: store time
    setTimeLogMap((prev) => ({
      ...prev,
      [task.id]: { ...(prev[task.id] || {}), [dateStr]: minutes },
    }));
    soundManager.playCompletion();
    setSidebarTask(null);

    try {
      await Promise.all([
        fetch("/api/tasks/monthly-grid/complete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ taskId: task.id, date: dateStr, completed: true }),
        }),
        fetch("/api/tasks/monthly-grid/time-log", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ taskId: task.id, date: dateStr, minutes }),
        }),
      ]);
    } catch (err) {
      console.error("Time log save error:", err);
    }
  };

  const handleSkipLog = async () => {
    if (!sidebarTask) return;
    const { task, dateStr } = sidebarTask;

    // Optimistic: mark completed, no time
    setCompletionMap((prev) => ({
      ...prev,
      [task.id]: [...(prev[task.id] || []), dateStr],
    }));
    soundManager.playCompletion();
    setSidebarTask(null);

    try {
      await fetch("/api/tasks/monthly-grid/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId: task.id, date: dateStr, completed: true }),
      });
    } catch (err) {
      console.error("Skip log error:", err);
    }
  };

  const handleEditHabit = (task: TaskRecord) => {
    soundManager.playClick();
    setEditingHabit(task);
    setIsModalOpen(true);
  };

  const handleDeleteHabitConfirm = async () => {
    if (!habitToDelete) return;
    soundManager.playClick();
    try {
      const res = await fetch(`/api/tasks/${habitToDelete.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        soundManager.playCompletion();
        loadGrid(selectedMonth);
      } else {
        soundManager.playError();
      }
    } catch (err) {
      soundManager.playError();
    } finally {
      setHabitToDelete(null);
    }
  };

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.75rem" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
            <h2 style={{ fontSize: "1.75rem", fontWeight: 900, letterSpacing: "-0.03em" }}>
              Monthly Habit Tracker
            </h2>
          </div>
          <p style={{ color: "var(--text-secondary)", marginTop: "0.2rem", fontSize: "0.9rem" }}>
            Track daily execution of recurring monthly habits for {monthLabel}
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          {/* Stats Pills */}
          <div style={{ display: "flex", gap: "0.75rem" }}>
            <div
              style={{
                backgroundColor: "var(--bg-card-high)",
                border: "1px solid var(--border-color)",
                borderRadius: "12px",
                padding: "0.5rem 1rem",
                display: "flex",
                alignItems: "center",
                gap: "0.4rem",
              }}
            >
              <Percent size={14} style={{ color: "var(--accent-blue)" }} />
              <span style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 700 }}>MONTH</span>
              <span style={{ fontSize: "1.1rem", fontWeight: 900, color: "var(--accent-blue)" }}>{stats.overallPercent}%</span>
            </div>
            <div
              style={{
                backgroundColor: "var(--bg-card-high)",
                border: "1px solid var(--border-color)",
                borderRadius: "12px",
                padding: "0.5rem 1rem",
                display: "flex",
                alignItems: "center",
                gap: "0.4rem",
              }}
            >
              <CheckCircle2 size={14} style={{ color: "var(--accent-green)" }} />
              <span style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 700 }}>TODAY</span>
              <span style={{ fontSize: "1.1rem", fontWeight: 900, color: "var(--accent-green)" }}>{stats.todayPercent}%</span>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
            <button
              onClick={() => {
                soundManager.playClick();
                setIsNotesOpen(true);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.4rem",
                backgroundColor: "var(--bg-card)",
                border: "1px solid var(--border-subtle)",
                color: "var(--text-primary)",
                padding: "0.6rem 1.1rem",
                borderRadius: "10px",
                fontWeight: 700,
                fontSize: "0.85rem",
                cursor: "pointer",
              }}
            >
              <FileText size={16} style={{ color: "var(--accent-blue)" }} />
              <span>Monthly Notes</span>
            </button>

            <button
              onClick={() => {
                soundManager.playWhoosh();
                setEditingHabit(null);
                setIsModalOpen(true);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.4rem",
                backgroundColor: "var(--accent-blue)",
                color: "#000",
                padding: "0.6rem 1.1rem",
                borderRadius: "10px",
                fontWeight: 800,
                fontSize: "0.85rem",
                cursor: "pointer",
              }}
            >
              <Plus size={16} />
              Add Habit ({monthLabel})
            </button>
          </div>
        </div>
      </div>

      {/* Month Tabs Bar: Exactly 5 Months (2 Past, Active in Center, 2 Future) */}
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1.5rem" }}>
        <button
          onClick={() => {
            soundManager.playClick();
            navigateMonth(-1);
          }}
          title="Previous Month"
          style={{
            padding: "0.55rem 0.75rem",
            borderRadius: "8px",
            backgroundColor: "var(--bg-card)",
            border: "1px solid var(--border-subtle)",
            color: "var(--text-secondary)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
          }}
        >
          <ChevronLeft size={18} />
        </button>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "0.5rem", flex: 1 }}>
          {monthTabs.map((m) => {
            const isActive = m === selectedMonth;
            const isCurrent = m === currentMonthStr;
            const isFuture = m > currentMonthStr;
            const [y, mon] = m.split("-");
            const label = `${MONTH_NAMES_SHORT[parseInt(mon) - 1]} '${y.slice(-2)}`;
            return (
              <button
                key={m}
                onClick={() => {
                  soundManager.playClick();
                  setSelectedMonth(m);
                }}
                style={{
                  padding: "0.55rem 0.75rem",
                  borderRadius: "8px",
                  fontSize: "0.85rem",
                  fontWeight: 800,
                  textAlign: "center",
                  backgroundColor: isActive
                    ? "var(--accent-blue)"
                    : isCurrent
                    ? "rgba(74, 225, 118, 0.1)"
                    : "var(--bg-card)",
                  color: isActive
                    ? "#00285d"
                    : isCurrent
                    ? "var(--accent-green)"
                    : isFuture
                    ? "var(--text-primary)"
                    : "var(--text-secondary)",
                  border: isActive
                    ? "none"
                    : isCurrent
                    ? "1px solid var(--accent-green)"
                    : "1px solid var(--border-subtle)",
                  whiteSpace: "nowrap",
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
                  <span style={{ fontSize: "0.6rem", fontWeight: 800, padding: "0.05rem 0.3rem", borderRadius: "4px", backgroundColor: "rgba(74, 225, 118, 0.25)", color: "var(--accent-green)" }}>
                    NOW
                  </span>
                )}
                {isFuture && !isActive && (
                  <span style={{ fontSize: "0.6rem", opacity: 0.6, color: "var(--accent-blue)" }}>✦</span>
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
          title="Next Month"
          style={{
            padding: "0.55rem 0.75rem",
            borderRadius: "8px",
            backgroundColor: "var(--bg-card)",
            border: "1px solid var(--border-subtle)",
            color: "var(--text-secondary)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
          }}
        >
          <ChevronRight size={18} />
        </button>
      </div>


      {loading ? (
        <div style={{ color: "var(--text-muted)", padding: "2rem 0" }}>Loading habit grid...</div>
      ) : monthlyTasks.length === 0 ? (
        <div
          style={{
            backgroundColor: "var(--bg-card)",
            borderRadius: "16px",
            padding: "3rem",
            border: "1px solid var(--border-subtle)",
            textAlign: "center",
          }}
        >
          <Calendar size={48} style={{ color: "var(--text-muted)", margin: "0 auto 1rem" }} />
          <h3 style={{ fontSize: "1.15rem", fontWeight: 800, marginBottom: "0.5rem" }}>No habits for {monthLabel}</h3>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>
            Click "Add Habit" to create your first monthly recurring task for this month.
          </p>
        </div>
      ) : (
        <>
          {/* Daily Habit Metrics & Graph Section */}
          <div
            style={{
              backgroundColor: "var(--bg-card)",
              borderRadius: "16px",
              border: "1px solid var(--border-subtle)",
              padding: "1.25rem 1.5rem",
              marginBottom: "1.5rem",
            }}
          >
            {/* Graph Header with View Switcher Tabs and Summary Badges */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "1rem",
                marginBottom: "1.25rem",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                {/* View Switcher Tabs */}
                <div
                  style={{
                    display: "flex",
                    backgroundColor: "var(--bg-card-high)",
                    padding: "0.25rem",
                    borderRadius: "10px",
                    border: "1px solid var(--border-subtle)",
                    gap: "0.25rem",
                  }}
                >
                  <button
                    onClick={() => {
                      soundManager.playClick();
                      setGraphTab("time");
                    }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.4rem",
                      padding: "0.45rem 0.85rem",
                      borderRadius: "7px",
                      fontSize: "0.8rem",
                      fontWeight: 800,
                      backgroundColor: graphTab === "time" ? "var(--accent-blue)" : "transparent",
                      color: graphTab === "time" ? "#00285d" : "var(--text-secondary)",
                      border: "none",
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                    }}
                  >
                    <Clock size={14} />
                    <span>Daily Time Spent</span>
                  </button>

                  <button
                    onClick={() => {
                      soundManager.playClick();
                      setGraphTab("rate");
                    }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.4rem",
                      padding: "0.45rem 0.85rem",
                      borderRadius: "7px",
                      fontSize: "0.8rem",
                      fontWeight: 800,
                      backgroundColor: graphTab === "rate" ? "var(--accent-blue)" : "transparent",
                      color: graphTab === "rate" ? "#00285d" : "var(--text-secondary)",
                      border: "none",
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                    }}
                  >
                    <Activity size={14} />
                    <span>Execution Rate (%)</span>
                  </button>
                </div>

                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 600 }}>
                  ({monthLabel})
                </span>
              </div>

              {/* Summary Stats Badges */}
              {graphTab === "time" ? (
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", fontSize: "0.78rem" }}>
                  <div
                    style={{
                      backgroundColor: "rgba(77, 142, 255, 0.1)",
                      border: "1px solid rgba(77, 142, 255, 0.25)",
                      padding: "0.3rem 0.75rem",
                      borderRadius: "8px",
                      fontWeight: 700,
                      color: "var(--accent-blue)",
                    }}
                  >
                    Total: <strong>{formatMinutes(dailyTimeSpentData.grandTotalMins)}</strong>
                  </div>

                  <div
                    style={{
                      backgroundColor: "rgba(74, 225, 118, 0.1)",
                      border: "1px solid rgba(74, 225, 118, 0.25)",
                      padding: "0.3rem 0.75rem",
                      borderRadius: "8px",
                      fontWeight: 700,
                      color: "var(--accent-green)",
                    }}
                  >
                    Avg: <strong>{formatMinutes(dailyTimeSpentData.avgDailyMins)}/day</strong>
                  </div>

                  {dailyTimeSpentData.peakMinutes > 0 && (
                    <div
                      style={{
                        backgroundColor: "rgba(245, 158, 11, 0.1)",
                        border: "1px solid rgba(245, 158, 11, 0.25)",
                        padding: "0.3rem 0.75rem",
                        borderRadius: "8px",
                        fontWeight: 700,
                        color: "#f59e0b",
                      }}
                    >
                      Peak: <strong>Day {dailyTimeSpentData.peakDayNum} ({formatMinutes(dailyTimeSpentData.peakMinutes)})</strong>
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ display: "flex", gap: "1rem", fontSize: "0.75rem", fontWeight: 700 }}>
                  <span style={{ display: "flex", alignItems: "center", gap: "0.3rem", color: "#4ae176" }}>
                    <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#4ae176" }} /> 80%+ High
                  </span>
                  <span style={{ display: "flex", alignItems: "center", gap: "0.3rem", color: "#4d8eff" }}>
                    <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#4d8eff" }} /> 50%+ Moderate
                  </span>
                  <span style={{ display: "flex", alignItems: "center", gap: "0.3rem", color: "var(--text-muted)" }}>
                    <Lock size={11} /> Locked Future
                  </span>
                </div>
              )}
            </div>

            {/* TAB 1: Daily Time Spent Line Graph */}
            {graphTab === "time" && (
              <div style={{ height: "180px", width: "100%", marginTop: "0.5rem" }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={dailyTimeSpentData.series}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="monthlyHabitTimeGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--accent-blue)" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="var(--accent-blue)" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#272a31" vertical={false} />
                    <XAxis
                      dataKey="dayNum"
                      stroke="#8c909f"
                      fontSize={11}
                      tickLine={false}
                      tickFormatter={(d) => `${d}`}
                    />
                    <YAxis
                      stroke="#8c909f"
                      fontSize={11}
                      tickLine={false}
                      tickFormatter={(val) => (val >= 60 ? `${(val / 60).toFixed(0)}h` : `${val}m`)}
                    />
                    <Tooltip
                      content={({ active, payload, label }) => {
                        if (active && payload && payload.length) {
                          const item = payload[0].payload;
                          return (
                            <div
                              style={{
                                backgroundColor: "#191b23",
                                border: "1px solid #424754",
                                borderRadius: "10px",
                                padding: "0.75rem 1rem",
                                boxShadow: "0 10px 30px rgba(0,0,0,0.6)",
                                minWidth: "190px",
                              }}
                            >
                              <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", marginBottom: "0.25rem" }}>
                                {monthLabel} · Day {label} {item.isToday ? "(Today)" : ""}
                              </div>
                              <div style={{ fontSize: "1.2rem", fontWeight: 900, color: "var(--accent-blue)", marginBottom: "0.4rem" }}>
                                {item.minutes > 0 ? `${item.minutes} mins (${(item.minutes / 60).toFixed(1)} hrs)` : "0 mins logged"}
                              </div>
                              {item.habitBreakdown && item.habitBreakdown.length > 0 && (
                                <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem", borderTop: "1px solid #2e3340", paddingTop: "0.4rem" }}>
                                  {item.habitBreakdown.map((h: any, idx: number) => (
                                    <div key={idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.72rem", gap: "0.5rem" }}>
                                      <span style={{ display: "flex", alignItems: "center", gap: "0.35rem", color: "var(--text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                        <span style={{ width: "6px", height: "6px", borderRadius: "50%", backgroundColor: h.color, flexShrink: 0 }} />
                                        {h.title}
                                      </span>
                                      <span style={{ fontWeight: 800, color: h.color }}>{h.minutes}m</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="minutes"
                      stroke="var(--accent-blue)"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#monthlyHabitTimeGradient)"
                      dot={(props: any) => {
                        const { cx, cy, payload } = props;
                        if (!cx || !cy) return null;
                        if (payload.minutes > 0) {
                          return (
                            <circle
                              key={`dot-${payload.dayNum}`}
                              cx={cx}
                              cy={cy}
                              r={payload.isToday ? 5 : 3.5}
                              fill="var(--accent-blue)"
                              stroke="#191b23"
                              strokeWidth={2}
                            />
                          );
                        }
                        return null;
                      }}
                      activeDot={{
                        r: 6,
                        fill: "#4ae176",
                        stroke: "#191b23",
                        strokeWidth: 2,
                      }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* TAB 2: Daily Activity Execution Rate Bar Graph */}
            {graphTab === "rate" && (
              <div style={{ display: "flex", alignItems: "flex-end", gap: "4px", height: "100px", paddingTop: "10px" }}>
                {dailyActivityData.map((d) => {
                  const barColor =
                    d.percentage >= 80
                      ? "#4ae176"
                      : d.percentage >= 50
                      ? "#4d8eff"
                      : d.percentage > 0
                      ? "#ec4899"
                      : "rgba(255, 255, 255, 0.08)";

                  const heightPercent = d.isFuture ? 12 : Math.max(d.percentage, 6);

                  return (
                    <div
                      key={d.dayNum}
                      style={{
                        flex: 1,
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        height: "100%",
                        justifyContent: "flex-end",
                        position: "relative",
                      }}
                      title={
                        d.isFuture
                          ? `Day ${d.dayNum}: Locked (Future Date)`
                          : `Day ${d.dayNum}: ${d.completedCount}/${d.totalHabits} completed (${d.percentage}%)`
                      }
                    >
                      {/* Tooltip value */}
                      <div
                        style={{
                          fontSize: "0.58rem",
                          fontWeight: 800,
                          color: d.isToday ? "var(--accent-blue)" : "var(--text-muted)",
                          marginBottom: "3px",
                        }}
                      >
                        {d.isFuture ? (
                          <Lock size={8} style={{ opacity: 0.4 }} />
                        ) : (
                          `${d.percentage}%`
                        )}
                      </div>

                      {/* Activity Bar */}
                      <div
                        style={{
                          width: "100%",
                          height: `${heightPercent}%`,
                          backgroundColor: d.isFuture ? "rgba(255, 255, 255, 0.03)" : barColor,
                          border: d.isFuture ? "1px dashed rgba(255, 255, 255, 0.15)" : "none",
                          borderRadius: "3px 3px 0 0",
                          transition: "all 0.2s ease",
                          opacity: d.isFuture ? 0.35 : 1,
                        }}
                      />

                      {/* Day Number */}
                      <div
                        style={{
                          fontSize: "0.62rem",
                          fontWeight: d.isToday ? 900 : 600,
                          color: d.isToday ? "var(--accent-blue)" : "var(--text-muted)",
                          marginTop: "4px",
                        }}
                      >
                        {d.dayNum}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          /* Habit Grid Table */
          <div
            style={{
              backgroundColor: "var(--bg-card)",
              borderRadius: "16px",
              border: "1px solid var(--border-subtle)",
              overflow: "hidden",
            }}
          >
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: `${240 + daysInMonth * 40}px` }}>
              <thead>
                <tr>
                  <th
                    style={{
                      position: "sticky",
                      left: 0,
                      backgroundColor: "var(--bg-card-high)",
                      padding: "0.75rem 1rem",
                      textAlign: "left",
                      fontSize: "0.72rem",
                      fontWeight: 700,
                      color: "var(--text-muted)",
                      letterSpacing: "0.1em",
                      textTransform: "uppercase",
                      borderBottom: "1px solid var(--border-subtle)",
                      minWidth: "240px",
                      zIndex: 2,
                    }}
                  >
                    HABIT
                  </th>
                  {Array.from({ length: daysInMonth }).map((_, i) => {
                    const dayNum = i + 1;
                    const dayStr = `${selectedMonth}-${String(dayNum).padStart(2, "0")}`;
                    const isToday = dayStr === todayStr;
                    return (
                      <th
                        key={dayNum}
                        style={{
                          padding: "0.5rem 0.15rem",
                          textAlign: "center",
                          fontSize: "0.72rem",
                          fontWeight: isToday ? 900 : 600,
                          color: isToday ? "var(--accent-blue)" : "var(--text-muted)",
                          borderBottom: "1px solid var(--border-subtle)",
                          backgroundColor: isToday ? "rgba(77, 142, 255, 0.08)" : "var(--bg-card-high)",
                          minWidth: "36px",
                        }}
                      >
                        {dayNum}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {monthlyTasks.map((task) => {
                  const taskColor = AREA_COLORS[task.lifeArea] || "#4d8eff";
                  const taskCompletions = completionMap[task.id] || [];

                  // Calculate Start Day based on creation date
                  let startDay = 1;
                  let createdLabel = "";
                  if (task.createdAt) {
                    const cDate = new Date(task.createdAt);
                    const cYear = cDate.getFullYear();
                    const cMonth = String(cDate.getMonth() + 1).padStart(2, "0");
                    const cKey = `${cYear}-${cMonth}`;

                    if (cKey === selectedMonth) {
                      startDay = cDate.getDate();
                      createdLabel = ` (Started ${MONTH_NAMES_SHORT[cDate.getMonth()]} ${cDate.getDate()})`;
                    } else if (cKey > selectedMonth) {
                      startDay = 999;
                    }
                  }

                  const taskCompletedDays = taskCompletions.filter(
                    (d) => d >= `${selectedMonth}-01` && d <= `${selectedMonth}-${String(daysInMonth).padStart(2, "0")}`
                  ).length;

                  const daysLimit = isCurrentMonth ? Math.min(nowObj.getDate(), daysInMonth) : daysInMonth;
                  const eligibleDaysSoFar = Math.max(0, daysLimit - (startDay - 1));
                  const taskPercent = eligibleDaysSoFar > 0 ? Math.round((taskCompletedDays / eligibleDaysSoFar) * 100) : 0;

                  return (
                    <tr key={task.id}>
                      {/* Task Name Cell (sticky) with Edit & Delete options */}
                      <td
                        style={{
                          position: "sticky",
                          left: 0,
                          backgroundColor: "var(--bg-card)",
                          padding: "0.65rem 1rem",
                          borderBottom: "1px solid var(--border-subtle)",
                          zIndex: 1,
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                          <div
                            style={{
                              width: "4px",
                              height: "26px",
                              borderRadius: "2px",
                              backgroundColor: taskColor,
                            }}
                          />
                          <div style={{ flex: 1, overflow: "hidden" }}>
                            <div
                              style={{
                                fontSize: "0.85rem",
                                fontWeight: 700,
                                color: "var(--text-primary)",
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {task.title}
                            </div>
                            <div style={{ fontSize: "0.68rem", color: taskColor, fontWeight: 600, marginTop: "1px" }}>
                              {task.lifeArea} · {taskPercent}%{createdLabel}
                            </div>
                          </div>

                          {/* Edit & Delete Action Buttons */}
                          <div style={{ display: "flex", alignItems: "center", gap: "0.25rem", marginLeft: "0.5rem" }}>
                            <button
                              onClick={() => handleEditHabit(task)}
                              title="Edit Habit"
                              style={{
                                padding: "0.3rem",
                                borderRadius: "6px",
                                border: "1px solid var(--border-subtle)",
                                backgroundColor: "var(--bg-card-high)",
                                color: "var(--text-secondary)",
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                              }}
                            >
                              <Edit3 size={13} />
                            </button>
                            <button
                              onClick={() => setHabitToDelete(task)}
                              title="Delete Habit"
                              style={{
                                padding: "0.3rem",
                                borderRadius: "6px",
                                border: "1px solid rgba(239, 68, 68, 0.3)",
                                backgroundColor: "rgba(239, 68, 68, 0.1)",
                                color: "var(--accent-danger)",
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                              }}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      </td>

                      {/* Checkbox Cells */}
                      {Array.from({ length: daysInMonth }).map((_, i) => {
                        const dayNum = i + 1;
                        const dayStr = `${selectedMonth}-${String(dayNum).padStart(2, "0")}`;
                        const isCompleted = taskCompletions.includes(dayStr);
                        const isToday = dayStr === todayStr;
                        const isFuture = dayStr > todayStr;
                        const isBeforeCreation = dayNum < startDay;

                        const loggedMins = timeLogMap[task.id]?.[dayStr];
                        const isPast = dayStr < todayStr;
                        const isAutoZero = isPast && !isBeforeCreation && (loggedMins === undefined || loggedMins === 0);

                        return (
                          <td
                            key={dayNum}
                            style={{
                              textAlign: "center",
                              padding: "0.35rem",
                              borderBottom: "1px solid var(--border-subtle)",
                              backgroundColor: isToday ? "rgba(77, 142, 255, 0.05)" : "transparent",
                            }}
                          >
                            <button
                              onClick={() => handleToggleCompletion(task.id, dayStr)}
                              disabled={isFuture || isBeforeCreation}
                              title={
                                isBeforeCreation
                                  ? `Habit created on day ${startDay} (Inactive prior to start date)`
                                  : isFuture
                                  ? "Locked (Future Date)"
                                  : isCompleted
                                  ? `Day ${dayNum}: Completed (${loggedMins !== undefined ? `${loggedMins}m logged` : "0m logged"}) — Click to edit time log`
                                  : isPast
                                  ? `Day ${dayNum}: Unlogged past day (Considered 0m) — Click to log time`
                                  : `Day ${dayNum}: Click to log time`
                              }
                              style={{
                                width: "24px",
                                height: "24px",
                                borderRadius: "6px",
                                border: isCompleted
                                  ? "none"
                                  : isBeforeCreation
                                  ? "1px dashed var(--border-subtle)"
                                  : isFuture
                                  ? "1px solid var(--border-subtle)"
                                  : isAutoZero
                                  ? `1px dashed ${taskColor}70`
                                  : `2px solid ${taskColor}50`,
                                backgroundColor: isCompleted
                                  ? taskColor
                                  : isBeforeCreation
                                  ? "rgba(255, 255, 255, 0.02)"
                                  : isFuture
                                  ? "var(--bg-card-high)"
                                  : "transparent",
                                cursor: isFuture || isBeforeCreation ? "not-allowed" : "pointer",
                                opacity: isBeforeCreation ? 0.25 : isFuture && !isCompleted ? 0.35 : 1,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                margin: "0 auto",
                                transition: "all 0.15s ease",
                              }}
                            >
                              {isCompleted ? (
                                <CheckCircle2 size={15} style={{ color: "#000" }} />
                              ) : isBeforeCreation ? (
                                <span style={{ fontSize: "0.7rem", color: "var(--text-muted)", fontWeight: 700 }}>—</span>
                              ) : isFuture ? (
                                <Lock size={10} style={{ color: "var(--text-muted)", opacity: 0.5 }} />
                              ) : isAutoZero ? (
                                <span style={{ fontSize: "0.55rem", color: "var(--text-muted)", fontWeight: 800 }}>0m</span>
                              ) : null}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        </>
      )}

      {/* Task Form Modal (Add & Edit Habit) */}
      <TaskFormModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingHabit(null);
        }}
        onSuccess={() => {
          loadGrid(selectedMonth);
          setIsModalOpen(false);
          setEditingHabit(null);
        }}
        defaultScope="monthly"
        defaultMonthScope={selectedMonth}
        editingTask={editingHabit}
      />

      {/* Confirmation Dialog for Habit Deletion */}
      <ConfirmDialog
        isOpen={!!habitToDelete}
        title="Delete Monthly Habit"
        message={`Are you sure you want to delete the habit "${habitToDelete?.title}"? This will permanently remove it along with its completion history.`}
        confirmLabel="Delete Habit"
        onConfirm={handleDeleteHabitConfirm}
        onCancel={() => setHabitToDelete(null)}
      />

      {/* Time Log Sidebar */}
      {sidebarTask && (
        <TimeLogSidebar
          isOpen={!!sidebarTask}
          taskTitle={sidebarTask.task.title}
          taskColor={AREA_COLORS[sidebarTask.task.lifeArea] || "#4d8eff"}
          lifeArea={sidebarTask.task.lifeArea}
          dateStr={sidebarTask.dateStr}
          estimatedMinutes={sidebarTask.task.estimatedDuration ?? undefined}
          existingMinutes={timeLogMap[sidebarTask.task.id]?.[sidebarTask.dateStr]}
          onLogTime={handleLogTime}
          onSkip={handleSkipLog}
          onClose={() => setSidebarTask(null)}
        />
      )}

      {/* Monthly Notes Slide-in Right Sidebar Drawer */}
      <NotesSidebar
        isOpen={isNotesOpen}
        scopeType="monthly"
        scopeKey={selectedMonth}
        title={`Monthly Notes (${monthLabel})`}
        subtitle="Record monthly focus, wins, reflections, and notes"
        onClose={() => setIsNotesOpen(false)}
      />
    </div>
  );
}
