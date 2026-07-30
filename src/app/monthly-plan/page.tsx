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
} from "lucide-react";
import { soundManager } from "@/lib/sounds";
import { TaskRecord } from "@/lib/task-tree";
import TaskFormModal from "@/components/tasks/TaskFormModal";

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

export default function MonthlyPlanPage() {
  const [monthlyTasks, setMonthlyTasks] = useState<TaskRecord[]>([]);
  const [completionMap, setCompletionMap] = useState<Record<string, string[]>>({});
  const [stats, setStats] = useState({ overallPercent: 0, todayPercent: 0, totalTasks: 0, daysInMonth: 31, daysSoFar: 1 });
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Month tabs
  const [selectedMonth, setSelectedMonth] = useState(
    new Date().toISOString().substring(0, 7)
  );

  // Generate tabs: previous months + current month
  const monthTabs = useMemo(() => {
    const tabs: string[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      tabs.push(d.toISOString().substring(0, 7));
    }
    return tabs;
  }, []);

  const loadGrid = async (month: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/tasks/monthly-grid?month=${month}`);
      const data = await res.json();
      if (data.tasks) setMonthlyTasks(data.tasks);
      if (data.completions) setCompletionMap(data.completions);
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

  // Parse month
  const [yearStr, monthStr] = selectedMonth.split("-");
  const year = parseInt(yearStr);
  const monthIdx = parseInt(monthStr) - 1;
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const todayStr = new Date().toISOString().split("T")[0];
  const monthLabel = new Date(year, monthIdx).toLocaleString("default", { month: "long", year: "numeric" });

  const handleToggleCompletion = async (taskId: string, dateStr: string) => {
    soundManager.playClick();

    const existing = completionMap[taskId] || [];
    const isCompleted = existing.includes(dateStr);

    if (isCompleted) {
      // Remove completion (uncomplete)
      setCompletionMap((prev) => ({
        ...prev,
        [taskId]: prev[taskId].filter((d) => d !== dateStr),
      }));
    } else {
      // Add completion
      setCompletionMap((prev) => ({
        ...prev,
        [taskId]: [...(prev[taskId] || []), dateStr],
      }));
      soundManager.playCompletion();

      // POST to completions API
      try {
        await fetch("/api/completions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ taskId }),
        });
      } catch (err) {
        console.error(err);
      }
    }
  };

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.75rem" }}>
        <div>
          <h2 style={{ fontSize: "1.75rem", fontWeight: 900, letterSpacing: "-0.03em" }}>
            Monthly Habit Tracker
          </h2>
          <p style={{ color: "var(--text-secondary)", marginTop: "0.2rem", fontSize: "0.9rem" }}>
            Track daily execution of recurring monthly habits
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

          <button
            onClick={() => {
              soundManager.playWhoosh();
              setIsModalOpen(true);
            }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.4rem",
              backgroundColor: "var(--accent-blue)",
              color: "#00285d",
              padding: "0.6rem 1.1rem",
              borderRadius: "10px",
              fontWeight: 700,
              fontSize: "0.85rem",
              boxShadow: "0 4px 15px rgba(77, 142, 255, 0.25)",
            }}
          >
            <Plus size={16} />
            Add Habit
          </button>
        </div>
      </div>

      {/* Month Tabs */}
      <div style={{ display: "flex", gap: "0.35rem", marginBottom: "1.5rem", overflowX: "auto" }}>
        {monthTabs.map((m) => {
          const isActive = m === selectedMonth;
          const label = new Date(parseInt(m.split("-")[0]), parseInt(m.split("-")[1]) - 1).toLocaleString("default", { month: "short", year: "2-digit" });
          return (
            <button
              key={m}
              onClick={() => {
                soundManager.playClick();
                setSelectedMonth(m);
              }}
              style={{
                padding: "0.5rem 1rem",
                borderRadius: "8px",
                fontSize: "0.82rem",
                fontWeight: 700,
                backgroundColor: isActive ? "var(--accent-blue)" : "var(--bg-card)",
                color: isActive ? "#00285d" : "var(--text-secondary)",
                border: isActive ? "none" : "1px solid var(--border-subtle)",
                whiteSpace: "nowrap",
              }}
            >
              {label}
            </button>
          );
        })}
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
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: `${180 + daysInMonth * 40}px` }}>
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
                      minWidth: "180px",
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
                  const taskCompletedDays = taskCompletions.filter(
                    (d) => d >= `${selectedMonth}-01` && d <= `${selectedMonth}-${String(daysInMonth).padStart(2, "0")}`
                  ).length;
                  const taskPercent = stats.daysSoFar > 0 ? Math.round((taskCompletedDays / stats.daysSoFar) * 100) : 0;

                  return (
                    <tr key={task.id}>
                      {/* Task Name Cell (sticky) */}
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
                              height: "24px",
                              borderRadius: "2px",
                              backgroundColor: taskColor,
                              boxShadow: `0 0 8px ${taskColor}60`,
                            }}
                          />
                          <div>
                            <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--text-primary)" }}>
                              {task.title}
                            </div>
                            <div style={{ fontSize: "0.68rem", color: taskColor, fontWeight: 600, marginTop: "1px" }}>
                              {task.lifeArea} · {taskPercent}%
                            </div>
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
                              disabled={isFuture}
                              style={{
                                width: "24px",
                                height: "24px",
                                borderRadius: "6px",
                                border: isCompleted
                                  ? "none"
                                  : isFuture
                                  ? "1px solid var(--border-subtle)"
                                  : `2px solid ${taskColor}50`,
                                backgroundColor: isCompleted
                                  ? taskColor
                                  : isFuture
                                  ? "var(--bg-card-high)"
                                  : "transparent",
                                cursor: isFuture ? "not-allowed" : "pointer",
                                opacity: isFuture ? 0.3 : 1,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                margin: "0 auto",
                                transition: "all 0.15s ease",
                                boxShadow: isCompleted ? `0 0 8px ${taskColor}50` : "none",
                              }}
                            >
                              {isCompleted && (
                                <span style={{ color: "#000", fontSize: "0.7rem", fontWeight: 900 }}>✓</span>
                              )}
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
      )}

      {/* Modal */}
      {isModalOpen && (
        <TaskFormModal
          isOpen={isModalOpen}
          defaultScope="monthly"
          defaultMonthScope={selectedMonth}
          onClose={() => setIsModalOpen(false)}
          onSuccess={() => loadGrid(selectedMonth)}
        />
      )}
    </div>
  );
}
