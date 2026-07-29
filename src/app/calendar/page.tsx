"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState, useMemo } from "react";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  X,
  CheckSquare,
} from "lucide-react";
import { soundManager } from "@/lib/sounds";
import { buildTaskTree, TaskRecord, TaskTreeNode } from "@/lib/task-tree";
import TaskTreeItem from "@/components/tasks/TaskTreeItem";

export default function CalendarPage() {
  const [tasksList, setTasksList] = useState<TaskRecord[]>([]);
  const [viewMode, setViewMode] = useState<"week" | "month">("week");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadTasks = async () => {
    try {
      const res = await fetch("/api/tasks");
      const data = await res.json();
      if (Array.isArray(data)) {
        setTasksList(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, []);

  const todayStr = useMemo(() => new Date().toISOString().split("T")[0], []);

  // Overdue tasks
  const overdueTasks = useMemo(() => {
    return tasksList.filter(
      (t) => t.dueDate && t.dueDate < todayStr && !t.completed
    );
  }, [tasksList, todayStr]);

  useEffect(() => {
    if (overdueTasks.length > 0) {
      soundManager.playOverdue();
    }
  }, [overdueTasks.length]);

  // Tasks mapped by YYYY-MM-DD
  const tasksByDay = useMemo(() => {
    const map = new Map<string, TaskRecord[]>();
    tasksList.forEach((task) => {
      if (task.dueDate) {
        const existing = map.get(task.dueDate) || [];
        existing.push(task);
        map.set(task.dueDate, existing);
      }
    });
    return map;
  }, [tasksList]);

  // Week days calculation
  const weekDays = useMemo(() => {
    const days: { dateStr: string; dayNum: number; dayName: string; isToday: boolean }[] = [];
    const curr = new Date(currentDate);
    const firstDay = curr.getDate() - curr.getDay(); // Sunday

    for (let i = 0; i < 7; i++) {
      const nextDay = new Date(curr.setDate(firstDay + i));
      const year = nextDay.getFullYear();
      const month = String(nextDay.getMonth() + 1).padStart(2, "0");
      const day = String(nextDay.getDate()).padStart(2, "0");
      const dateStr = `${year}-${month}-${day}`;

      days.push({
        dateStr,
        dayNum: nextDay.getDate(),
        dayName: nextDay.toLocaleString("default", { weekday: "short" }),
        isToday: dateStr === todayStr,
      });
    }
    return days;
  }, [currentDate, todayStr]);

  // Month days calculation
  const monthDays = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayOfWeek = new Date(year, month, 1).getDay();

    const days: { dateStr: string; dayNum: number; isToday: boolean }[] = [];
    for (let i = 1; i <= daysInMonth; i++) {
      const formattedMonth = String(month + 1).padStart(2, "0");
      const formattedDay = String(i).padStart(2, "0");
      const dateStr = `${year}-${formattedMonth}-${formattedDay}`;

      days.push({
        dateStr,
        dayNum: i,
        isToday: dateStr === todayStr,
      });
    }
    return { days, firstDayOfWeek };
  }, [currentDate, todayStr]);

  const selectedDayTasksTree = useMemo(() => {
    if (!selectedDay) return [];
    const dayTasks = tasksByDay.get(selectedDay) || [];
    return buildTaskTree(dayTasks);
  }, [selectedDay, tasksByDay]);

  const handleToggleComplete = async (taskId: string) => {
    try {
      const res = await fetch("/api/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId, onTime: true }),
      });
      if (res.ok) {
        soundManager.playCompletion();
        loadTasks();
      }
    } catch (err) {
      soundManager.playError();
    }
  };

  return (
    <div>
      {/* Overdue Banner */}
      {overdueTasks.length > 0 && (
        <div
          style={{
            backgroundColor: "rgba(239, 68, 68, 0.15)",
            border: "1px solid var(--accent-danger)",
            borderRadius: "10px",
            padding: "0.85rem 1.25rem",
            marginBottom: "1.5rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            animation: "pulse 2s infinite",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", color: "var(--accent-danger)" }}>
            <AlertTriangle size={20} />
            <span style={{ fontWeight: 600 }}>
              Overdue Banner: You have {overdueTasks.length} overdue task(s) needing attention!
            </span>
          </div>
          <button
            onClick={() => setSelectedDay(overdueTasks[0]?.dueDate || todayStr)}
            style={{
              padding: "0.35rem 0.75rem",
              borderRadius: "6px",
              backgroundColor: "var(--accent-danger)",
              color: "#fff",
              fontSize: "0.8rem",
              fontWeight: 600,
            }}
          >
            Review Overdue Tasks
          </button>
        </div>
      )}

      {/* Header controls */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
        <div>
          <h2 style={{ fontSize: "1.75rem", fontWeight: 700 }}>Calendar & Agenda</h2>
          <p style={{ color: "var(--text-secondary)", marginTop: "0.25rem" }}>
            Visual schedule with life area indicators & subtask progress
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          {/* View Toggle */}
          <div
            style={{
              display: "flex",
              backgroundColor: "var(--bg-card)",
              borderRadius: "8px",
              padding: "0.25rem",
              border: "1px solid var(--border-color)",
            }}
          >
            <button
              onClick={() => {
                soundManager.playClick();
                setViewMode("week");
              }}
              style={{
                padding: "0.4rem 0.85rem",
                borderRadius: "6px",
                fontSize: "0.85rem",
                fontWeight: 600,
                backgroundColor: viewMode === "week" ? "var(--accent-primary)" : "transparent",
                color: viewMode === "week" ? "#fff" : "var(--text-secondary)",
              }}
            >
              Week View
            </button>
            <button
              onClick={() => {
                soundManager.playClick();
                setViewMode("month");
              }}
              style={{
                padding: "0.4rem 0.85rem",
                borderRadius: "6px",
                fontSize: "0.85rem",
                fontWeight: 600,
                backgroundColor: viewMode === "month" ? "var(--accent-primary)" : "transparent",
                color: viewMode === "month" ? "#fff" : "var(--text-secondary)",
              }}
            >
              Month View
            </button>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <button
              onClick={() => {
                soundManager.playClick();
                const d = new Date(currentDate);
                d.setDate(d.getDate() - (viewMode === "week" ? 7 : 30));
                setCurrentDate(d);
              }}
              style={{ padding: "0.5rem", borderRadius: "6px", backgroundColor: "var(--bg-card)" }}
            >
              <ChevronLeft size={20} />
            </button>
            <button
              onClick={() => {
                soundManager.playClick();
                const d = new Date(currentDate);
                d.setDate(d.getDate() + (viewMode === "week" ? 7 : 30));
                setCurrentDate(d);
              }}
              style={{ padding: "0.5rem", borderRadius: "6px", backgroundColor: "var(--bg-card)" }}
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
      </div>

      {/* Week View */}
      {viewMode === "week" ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "0.75rem" }}>
          {weekDays.map((day) => {
            const dayTasks = tasksByDay.get(day.dateStr) || [];
            return (
              <div
                key={day.dateStr}
                onClick={() => {
                  soundManager.playClick();
                  setSelectedDay(day.dateStr);
                }}
                style={{
                  backgroundColor: "var(--bg-card)",
                  borderRadius: "12px",
                  padding: "1rem 0.75rem",
                  border: `1px solid ${day.isToday ? "var(--accent-primary)" : "var(--border-color)"}`,
                  minHeight: "280px",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  transition: "all 0.15s ease",
                }}
              >
                <div style={{ textAlign: "center", marginBottom: "0.75rem" }}>
                  <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", fontWeight: 500 }}>
                    {day.dayName}
                  </div>
                  <div
                    style={{
                      fontSize: "1.2rem",
                      fontWeight: 700,
                      color: day.isToday ? "var(--accent-primary)" : "var(--text-primary)",
                      marginTop: "0.15rem",
                    }}
                  >
                    {day.dayNum}
                  </div>
                </div>

                {/* Task Dots & Mini Cards */}
                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                  {dayTasks.map((t) => (
                    <div
                      key={t.id}
                      style={{
                        padding: "0.35rem 0.5rem",
                        borderRadius: "6px",
                        backgroundColor: "var(--bg-primary)",
                        borderLeft: `3px solid var(--area-${t.lifeArea}, var(--accent-primary))`,
                        fontSize: "0.75rem",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                      }}
                    >
                      <span
                        style={{
                          textDecoration: t.completed ? "line-through" : "none",
                          color: t.completed ? "var(--text-muted)" : "var(--text-primary)",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {t.title}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Month View */
        <div
          style={{
            backgroundColor: "var(--bg-card)",
            borderRadius: "12px",
            padding: "1.25rem",
            border: "1px solid var(--border-color)",
          }}
        >
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "0.5rem" }}>
            {Array.from({ length: monthDays.firstDayOfWeek }).map((_, idx) => (
              <div key={`m-empty-${idx}`} style={{ minHeight: "80px", opacity: 0.2 }} />
            ))}

            {monthDays.days.map((day) => {
              const dayTasks = tasksByDay.get(day.dateStr) || [];
              return (
                <div
                  key={day.dateStr}
                  onClick={() => {
                    soundManager.playClick();
                    setSelectedDay(day.dateStr);
                  }}
                  style={{
                    minHeight: "80px",
                    backgroundColor: day.isToday ? "rgba(99, 102, 241, 0.1)" : "var(--bg-primary)",
                    border: `1px solid ${day.isToday ? "var(--accent-primary)" : "var(--border-color)"}`,
                    borderRadius: "8px",
                    padding: "0.4rem",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ fontSize: "0.8rem", fontWeight: day.isToday ? 700 : 500 }}>
                    {day.dayNum}
                  </div>
                  {/* Colored dots per life area */}
                  <div style={{ display: "flex", gap: "0.25rem", flexWrap: "wrap", marginTop: "0.35rem" }}>
                    {dayTasks.map((t) => (
                      <span
                        key={t.id}
                        style={{
                          width: "8px",
                          height: "8px",
                          borderRadius: "50%",
                          backgroundColor: `var(--area-${t.lifeArea}, var(--accent-primary))`,
                        }}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Slide-In Side Panel for Selected Day */}
      {selectedDay && (
        <div
          style={{
            position: "fixed",
            top: 0,
            right: 0,
            bottom: 0,
            width: "420px",
            backgroundColor: "var(--bg-secondary)",
            borderLeft: "1px solid var(--border-color)",
            boxShadow: "-10px 0 25px rgba(0, 0, 0, 0.5)",
            zIndex: 100,
            padding: "1.5rem",
            display: "flex",
            flexDirection: "column",
            animation: "slideIn 0.2s ease",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
            <h3 style={{ fontSize: "1.2rem", fontWeight: 700 }}>
              Agenda: {selectedDay}
            </h3>
            <button onClick={() => setSelectedDay(null)} style={{ color: "var(--text-secondary)" }}>
              <X size={20} />
            </button>
          </div>

          <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {selectedDayTasksTree.length === 0 ? (
              <div style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
                No tasks scheduled for this day.
              </div>
            ) : (
              selectedDayTasksTree.map((node) => (
                <TaskTreeItem
                  key={node.id}
                  node={node}
                  onToggleComplete={handleToggleComplete}
                  onAddSubtask={() => {}}
                  onDeleteTask={() => {}}
                />
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
