"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState, useMemo } from "react";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  X,
  Plus,
  Clock,
  CheckSquare,
  Edit3,
  Trash2,
  Sparkles,
} from "lucide-react";
import { soundManager } from "@/lib/sounds";
import { buildTaskTree, TaskRecord, TaskTreeNode } from "@/lib/task-tree";
import TaskTreeItem from "@/components/tasks/TaskTreeItem";
import TaskFormModal from "@/components/tasks/TaskFormModal";
import ConfirmDialog from "@/components/ConfirmDialog";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const HOURS = Array.from({ length: 18 }, (_, i) => i + 6); // 6 AM to 11 PM (06:00 - 23:00)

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

export default function CalendarPage() {
  const [isMounted, setIsMounted] = useState(false);
  const [tasksList, setTasksList] = useState<TaskRecord[]>([]);
  const [viewMode, setViewMode] = useState<"timeline" | "week" | "month">("timeline");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedTimelineDate, setSelectedTimelineDate] = useState(() => {
    return new Date().toISOString().split("T")[0];
  });
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Modal & Edit State
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskRecord | null>(null);
  const [taskToDelete, setTaskToDelete] = useState<TaskRecord | null>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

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

  // Filter ONLY finite/daily tasks (Exclude monthly habits & yearly Gantt goals)
  const finiteTasks = useMemo(() => {
    return tasksList.filter(
      (t) =>
        t.taskScope === "daily" &&
        (t.taskScope as string) !== "monthly" &&
        (t.taskScope as string) !== "yearly" &&
        t.type !== "habit"
    );
  }, [tasksList]);

  // Overdue finite tasks
  const overdueTasks = useMemo(() => {
    return finiteTasks.filter(
      (t) => t.dueDate && t.dueDate < todayStr && !t.completed
    );
  }, [finiteTasks, todayStr]);

  useEffect(() => {
    if (overdueTasks.length > 0) {
      soundManager.playOverdue();
    }
  }, [overdueTasks.length]);

  // Tasks mapped by YYYY-MM-DD
  const tasksByDay = useMemo(() => {
    const map = new Map<string, TaskRecord[]>();
    finiteTasks.forEach((task) => {
      if (task.dueDate) {
        const existing = map.get(task.dueDate) || [];
        existing.push(task);
        map.set(task.dueDate, existing);
      }
    });
    return map;
  }, [finiteTasks]);

  // Current Month Label (e.g. "August 2026")
  const currentMonthLabel = useMemo(() => {
    return currentDate.toLocaleString("en-US", { month: "long", year: "numeric" });
  }, [currentDate]);

  // Selected Timeline Date Label
  const timelineDateLabel = useMemo(() => {
    const [y, m, d] = selectedTimelineDate.split("-").map(Number);
    const dateObj = new Date(y, m - 1, d);
    return dateObj.toLocaleDateString("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }, [selectedTimelineDate]);

  // Tasks for current selected timeline date
  const timelineDayTasks = useMemo(() => {
    return tasksByDay.get(selectedTimelineDate) || [];
  }, [tasksByDay, selectedTimelineDate]);

  // Split into scheduled and unscheduled timeline tasks
  const { scheduledTasksMap, unscheduledTasks } = useMemo(() => {
    const map = new Map<number, TaskRecord[]>();
    const unscheduled: TaskRecord[] = [];

    timelineDayTasks.forEach((t) => {
      if (t.scheduledTime) {
        const hour = parseInt(t.scheduledTime.split(":")[0], 10);
        const existing = map.get(hour) || [];
        existing.push(t);
        map.set(hour, existing);
      } else {
        unscheduled.push(t);
      }
    });

    return { scheduledTasksMap: map, unscheduledTasks: unscheduled };
  }, [timelineDayTasks]);

  // Week days calculation
  const weekDays = useMemo(() => {
    const days: { dateStr: string; dayNum: number; dayName: string; isToday: boolean }[] = [];
    const curr = new Date(currentDate);
    const firstDay = curr.getDate() - curr.getDay(); // Sunday

    for (let i = 0; i < 7; i++) {
      const nextDay = new Date(curr.getFullYear(), curr.getMonth(), firstDay + i);
      const year = nextDay.getFullYear();
      const month = String(nextDay.getMonth() + 1).padStart(2, "0");
      const day = String(nextDay.getDate()).padStart(2, "0");
      const dateStr = `${year}-${month}-${day}`;

      days.push({
        dateStr,
        dayNum: nextDay.getDate(),
        dayName: nextDay.toLocaleString("en-US", { weekday: "short" }),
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

  const handleDeleteTask = async () => {
    if (!taskToDelete) return;
    try {
      const res = await fetch(`/api/tasks/${taskToDelete.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        soundManager.playCompletion();
        loadTasks();
      }
    } catch (err) {
      soundManager.playError();
    } finally {
      setTaskToDelete(null);
    }
  };

  const navigateTimelineDay = (daysOffset: number) => {
    soundManager.playClick();
    const [y, m, d] = selectedTimelineDate.split("-").map(Number);
    const dateObj = new Date(y, m - 1, d + daysOffset);
    const yearStr = dateObj.getFullYear();
    const monthStr = String(dateObj.getMonth() + 1).padStart(2, "0");
    const dayStr = String(dateObj.getDate()).padStart(2, "0");
    setSelectedTimelineDate(`${yearStr}-${monthStr}-${dayStr}`);
  };

  const formattedSelectedDayLabel = useMemo(() => {
    if (!selectedDay) return "";
    const [y, m, d] = selectedDay.split("-").map(Number);
    const dateObj = new Date(y, m - 1, d);
    return dateObj.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  }, [selectedDay]);

  if (!isMounted) {
    return <div style={{ color: "var(--text-muted)", padding: "2rem 0" }}>Loading calendar...</div>;
  }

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
              Overdue Banner: You have {overdueTasks.length} separate task(s) needing attention!
            </span>
          </div>
          <button
            onClick={() => {
              const targetDate = overdueTasks[0]?.dueDate || todayStr;
              setSelectedTimelineDate(targetDate);
              setSelectedDay(targetDate);
            }}
            style={{
              padding: "0.35rem 0.75rem",
              borderRadius: "6px",
              backgroundColor: "var(--accent-danger)",
              color: "#fff",
              fontSize: "0.8rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Review Overdue Tasks
          </button>
        </div>
      )}

      {/* Header controls */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <h2 style={{ fontSize: "1.75rem", fontWeight: 900 }}>Calendar & Timeline</h2>
            <span
              style={{
                fontSize: "1.05rem",
                fontWeight: 800,
                color: "var(--accent-blue)",
                backgroundColor: "rgba(77, 142, 255, 0.12)",
                padding: "0.3rem 0.8rem",
                borderRadius: "10px",
                border: "1px solid rgba(77, 142, 255, 0.3)",
              }}
            >
              📅 {currentMonthLabel}
            </span>
          </div>
          <p style={{ color: "var(--text-secondary)", marginTop: "0.25rem", fontSize: "0.88rem" }}>
            Daily task schedule & timeline breakdown (Monthly habits & yearly Gantt goals excluded)
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          {/* Add Task Button */}
          <button
            onClick={() => {
              soundManager.playWhoosh();
              setEditingTask(null);
              setIsTaskModalOpen(true);
            }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.4rem",
              backgroundColor: "var(--accent-blue)",
              color: "#00285d",
              padding: "0.55rem 1.1rem",
              borderRadius: "10px",
              fontWeight: 800,
              fontSize: "0.85rem",
              cursor: "pointer",
            }}
          >
            <Plus size={16} />
            <span>Add Task</span>
          </button>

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
                setViewMode("timeline");
              }}
              style={{
                padding: "0.4rem 0.85rem",
                borderRadius: "6px",
                fontSize: "0.85rem",
                fontWeight: 600,
                backgroundColor: viewMode === "timeline" ? "var(--accent-primary)" : "transparent",
                color: viewMode === "timeline" ? "#fff" : "var(--text-secondary)",
                display: "flex",
                alignItems: "center",
                gap: "0.35rem",
                cursor: "pointer",
              }}
            >
              <Clock size={14} />
              <span>Timeline</span>
            </button>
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
                cursor: "pointer",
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
                cursor: "pointer",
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
              title="Previous Period"
              style={{ padding: "0.5rem", borderRadius: "6px", backgroundColor: "var(--bg-card)", cursor: "pointer" }}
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
              title="Next Period"
              style={{ padding: "0.5rem", borderRadius: "6px", backgroundColor: "var(--bg-card)", cursor: "pointer" }}
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
      </div>

      {/* TIMELINE VIEW MODE */}
      {viewMode === "timeline" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          {/* Timeline Date Header & Navigator */}
          <div
            style={{
              backgroundColor: "var(--bg-card)",
              borderRadius: "14px",
              padding: "1rem 1.25rem",
              border: "1px solid var(--border-color)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.8rem" }}>
              <button
                onClick={() => navigateTimelineDay(-1)}
                style={{
                  padding: "0.45rem 0.6rem",
                  borderRadius: "8px",
                  backgroundColor: "var(--bg-primary)",
                  border: "1px solid var(--border-subtle)",
                  color: "var(--text-primary)",
                  cursor: "pointer",
                }}
              >
                <ChevronLeft size={18} />
              </button>

              <div>
                <div style={{ fontSize: "0.75rem", color: "var(--accent-blue)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  Timeline Schedule
                </div>
                <h3 style={{ fontSize: "1.2rem", fontWeight: 900, color: "var(--text-primary)", marginTop: "0.1rem" }}>
                  {timelineDateLabel}
                </h3>
              </div>

              <button
                onClick={() => navigateTimelineDay(1)}
                style={{
                  padding: "0.45rem 0.6rem",
                  borderRadius: "8px",
                  backgroundColor: "var(--bg-primary)",
                  border: "1px solid var(--border-subtle)",
                  color: "var(--text-primary)",
                  cursor: "pointer",
                }}
              >
                <ChevronRight size={18} />
              </button>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              {selectedTimelineDate !== todayStr && (
                <button
                  onClick={() => {
                    soundManager.playClick();
                    setSelectedTimelineDate(todayStr);
                  }}
                  style={{
                    padding: "0.45rem 0.85rem",
                    borderRadius: "8px",
                    backgroundColor: "rgba(77, 142, 255, 0.15)",
                    border: "1px solid var(--accent-blue)",
                    color: "var(--accent-blue)",
                    fontSize: "0.82rem",
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  Jump to Today
                </button>
              )}

              <input
                type="date"
                value={selectedTimelineDate}
                onChange={(e) => {
                  if (e.target.value) setSelectedTimelineDate(e.target.value);
                }}
                style={{
                  padding: "0.45rem 0.75rem",
                  borderRadius: "8px",
                  backgroundColor: "var(--bg-primary)",
                  border: "1px solid var(--border-color)",
                  color: "var(--text-primary)",
                  fontSize: "0.85rem",
                  fontWeight: 600,
                }}
              />
            </div>
          </div>

          {/* Unscheduled / Anytime Tasks Section */}
          <div
            style={{
              backgroundColor: "var(--bg-card)",
              borderRadius: "14px",
              padding: "1.25rem",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Sparkles size={16} style={{ color: "var(--accent-blue)" }} />
                <h4 style={{ fontSize: "0.95rem", fontWeight: 800 }}>Unscheduled Tasks for Today ({unscheduledTasks.length})</h4>
              </div>
              <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                Tasks without a specific timeline hour
              </span>
            </div>

            {unscheduledTasks.length === 0 ? (
              <div style={{ fontSize: "0.85rem", color: "var(--text-muted)", fontStyle: "italic", padding: "0.5rem 0" }}>
                No unscheduled tasks for {timelineDateLabel}. All tasks have timeline slots or none are due.
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "0.75rem" }}>
                {unscheduledTasks.map((t) => {
                  const areaColor = AREA_COLORS[t.lifeArea] || "#4d8eff";
                  return (
                    <div
                      key={t.id}
                      style={{
                        padding: "0.75rem 0.9rem",
                        borderRadius: "10px",
                        backgroundColor: "var(--bg-primary)",
                        borderLeft: `4px solid ${areaColor}`,
                        border: "1px solid var(--border-subtle)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flex: 1, overflow: "hidden" }}>
                        <input
                          type="checkbox"
                          checked={t.completed}
                          onChange={() => handleToggleComplete(t.id)}
                          style={{ width: "16px", height: "16px", cursor: "pointer", accentColor: areaColor }}
                        />
                        <div style={{ flex: 1, overflow: "hidden" }}>
                          <div
                            style={{
                              fontSize: "0.88rem",
                              fontWeight: 700,
                              textDecoration: t.completed ? "line-through" : "none",
                              color: t.completed ? "var(--text-muted)" : "var(--text-primary)",
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {t.title}
                          </div>
                          <div style={{ fontSize: "0.7rem", color: areaColor, fontWeight: 700, marginTop: "2px" }}>
                            {t.lifeArea} · {t.deadlineType ? `Deadline: ${t.deadlineType.toUpperCase()}` : "No time"}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
                        <button
                          onClick={() => {
                            setEditingTask(t);
                            setIsTaskModalOpen(true);
                          }}
                          title="Edit Task Time"
                          style={{
                            padding: "0.3rem",
                            borderRadius: "6px",
                            backgroundColor: "var(--bg-card-high)",
                            color: "var(--text-secondary)",
                            border: "1px solid var(--border-subtle)",
                            cursor: "pointer",
                          }}
                        >
                          <Edit3 size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Hourly Timeline Grid */}
          <div
            style={{
              backgroundColor: "var(--bg-card)",
              borderRadius: "14px",
              padding: "1.25rem",
              border: "1px solid var(--border-color)",
            }}
          >
            <h4 style={{ fontSize: "1rem", fontWeight: 800, marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <Clock size={18} style={{ color: "var(--accent-blue)" }} />
              <span>Hourly Timeline Grid (06:00 AM - 11:00 PM)</span>
            </h4>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {HOURS.map((hour) => {
                const hourFormatted = String(hour).padStart(2, "0");
                const timeLabel = hour >= 12 ? (hour === 12 ? "12:00 PM" : `${hour - 12}:00 PM`) : `${hour}:00 AM`;
                const tasksInSlot = scheduledTasksMap.get(hour) || [];

                return (
                  <div
                    key={hour}
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "1rem",
                      padding: "0.6rem 0.8rem",
                      borderRadius: "10px",
                      backgroundColor: tasksInSlot.length > 0 ? "rgba(255, 255, 255, 0.02)" : "transparent",
                      borderBottom: "1px dashed var(--border-subtle)",
                      minHeight: "56px",
                    }}
                  >
                    {/* Hour Column */}
                    <div
                      style={{
                        width: "80px",
                        fontSize: "0.8rem",
                        fontWeight: 800,
                        color: "var(--text-secondary)",
                        paddingTop: "0.2rem",
                        flexShrink: 0,
                      }}
                    >
                      {timeLabel}
                    </div>

                    {/* Task Slots */}
                    <div style={{ flex: 1, display: "flex", flexWrap: "wrap", gap: "0.6rem" }}>
                      {tasksInSlot.length === 0 ? (
                        <div
                          style={{
                            fontSize: "0.75rem",
                            color: "var(--text-muted)",
                            opacity: 0.4,
                            paddingTop: "0.2rem",
                          }}
                        >
                          —
                        </div>
                      ) : (
                        tasksInSlot.map((t) => {
                          const areaColor = AREA_COLORS[t.lifeArea] || "#4d8eff";
                          return (
                            <div
                              key={t.id}
                              style={{
                                padding: "0.6rem 0.85rem",
                                borderRadius: "8px",
                                backgroundColor: "var(--bg-primary)",
                                borderLeft: `4px solid ${areaColor}`,
                                border: "1px solid var(--border-subtle)",
                                minWidth: "260px",
                                flex: "1 1 260px",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                              }}
                            >
                              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", overflow: "hidden", flex: 1 }}>
                                <input
                                  type="checkbox"
                                  checked={t.completed}
                                  onChange={() => handleToggleComplete(t.id)}
                                  style={{ width: "16px", height: "16px", cursor: "pointer", accentColor: areaColor }}
                                />
                                <div style={{ overflow: "hidden", flex: 1 }}>
                                  <div
                                    style={{
                                      fontSize: "0.88rem",
                                      fontWeight: 800,
                                      textDecoration: t.completed ? "line-through" : "none",
                                      color: t.completed ? "var(--text-muted)" : "var(--text-primary)",
                                      whiteSpace: "nowrap",
                                      overflow: "hidden",
                                      textOverflow: "ellipsis",
                                    }}
                                  >
                                    {t.title}
                                  </div>
                                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginTop: "2px" }}>
                                    <span
                                      style={{
                                        fontSize: "0.7rem",
                                        fontWeight: 800,
                                        color: areaColor,
                                        backgroundColor: `${areaColor}20`,
                                        padding: "0.1rem 0.4rem",
                                        borderRadius: "4px",
                                      }}
                                    >
                                      {t.scheduledTime}
                                    </span>
                                    {t.estimatedDuration && (
                                      <span style={{ fontSize: "0.7rem", color: "var(--text-muted)", fontWeight: 600 }}>
                                        ⏱️ {t.estimatedDuration} mins
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div style={{ display: "flex", alignItems: "center", gap: "0.25rem", marginLeft: "0.5rem" }}>
                                <button
                                  onClick={() => {
                                    setEditingTask(t);
                                    setIsTaskModalOpen(true);
                                  }}
                                  title="Edit Task"
                                  style={{
                                    padding: "0.3rem",
                                    borderRadius: "6px",
                                    backgroundColor: "var(--bg-card-high)",
                                    color: "var(--text-secondary)",
                                    border: "1px solid var(--border-subtle)",
                                    cursor: "pointer",
                                  }}
                                >
                                  <Edit3 size={13} />
                                </button>
                                <button
                                  onClick={() => setTaskToDelete(t)}
                                  title="Delete Task"
                                  style={{
                                    padding: "0.3rem",
                                    borderRadius: "6px",
                                    backgroundColor: "rgba(239, 68, 68, 0.1)",
                                    color: "var(--accent-danger)",
                                    border: "1px solid rgba(239, 68, 68, 0.3)",
                                    cursor: "pointer",
                                  }}
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* WEEK VIEW MODE */}
      {viewMode === "week" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "0.75rem" }}>
          {weekDays.map((day) => {
            const dayTasks = tasksByDay.get(day.dateStr) || [];
            return (
              <div
                key={day.dateStr}
                onClick={() => {
                  soundManager.playClick();
                  setSelectedDay(day.dateStr);
                  setSelectedTimelineDate(day.dateStr);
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
                  <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", fontWeight: 700, textTransform: "uppercase" }}>
                    {day.dayName}
                  </div>
                  <div
                    style={{
                      fontSize: "1.2rem",
                      fontWeight: 800,
                      color: day.isToday ? "var(--accent-primary)" : "var(--text-primary)",
                      marginTop: "0.15rem",
                    }}
                  >
                    {day.dayNum}
                  </div>
                </div>

                {/* Task Mini Cards */}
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
                          fontWeight: 600,
                        }}
                      >
                        {t.scheduledTime ? `[${t.scheduledTime}] ` : ""}{t.title}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MONTH VIEW MODE */}
      {viewMode === "month" && (
        <div
          style={{
            backgroundColor: "var(--bg-card)",
            borderRadius: "12px",
            padding: "1.25rem",
            border: "1px solid var(--border-color)",
          }}
        >
          {/* Weekday Header Row */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "0.5rem", marginBottom: "0.5rem" }}>
            {WEEKDAYS.map((dayName) => (
              <div
                key={dayName}
                style={{
                  textAlign: "center",
                  fontSize: "0.8rem",
                  fontWeight: 800,
                  color: "var(--text-secondary)",
                  padding: "0.4rem 0",
                  backgroundColor: "var(--bg-card-high)",
                  borderRadius: "6px",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                {dayName}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "0.5rem" }}>
            {Array.from({ length: monthDays.firstDayOfWeek }).map((_, idx) => (
              <div key={`m-empty-${idx}`} style={{ minHeight: "80px", opacity: 0.15 }} />
            ))}

            {monthDays.days.map((day) => {
              const dayTasks = tasksByDay.get(day.dateStr) || [];
              const [y, m, d] = day.dateStr.split("-").map(Number);
              const dateObj = new Date(y, m - 1, d);
              const dayOfWeekShort = dateObj.toLocaleString("default", { weekday: "short" });

              return (
                <div
                  key={day.dateStr}
                  onClick={() => {
                    soundManager.playClick();
                    setSelectedDay(day.dateStr);
                    setSelectedTimelineDate(day.dateStr);
                  }}
                  style={{
                    minHeight: "80px",
                    backgroundColor: day.isToday ? "rgba(99, 102, 241, 0.12)" : "var(--bg-primary)",
                    border: `1px solid ${day.isToday ? "var(--accent-primary)" : "var(--border-color)"}`,
                    borderRadius: "8px",
                    padding: "0.4rem",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: "0.8rem", fontWeight: day.isToday ? 800 : 600, color: day.isToday ? "var(--accent-primary)" : "var(--text-primary)" }}>
                      {day.dayNum}
                    </span>
                    <span style={{ fontSize: "0.65rem", color: "var(--text-muted)", fontWeight: 600 }}>
                      {dayOfWeekShort}
                    </span>
                  </div>

                  {/* Colored dots per life area */}
                  <div style={{ display: "flex", gap: "0.25rem", flexWrap: "wrap", marginTop: "0.35rem" }}>
                    {dayTasks.map((t) => (
                      <span
                        key={t.id}
                        title={`${t.scheduledTime ? `${t.scheduledTime} - ` : ""}${t.title}`}
                        style={{
                          width: "8px",
                          height: "8px",
                          borderRadius: "50%",
                          backgroundColor: AREA_COLORS[t.lifeArea] || "var(--accent-primary)",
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

      {/* Slide-In Side Panel for Selected Day Agenda */}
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
            <div>
              <div style={{ fontSize: "0.75rem", color: "var(--accent-blue)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Daily Agenda & Tasks
              </div>
              <h3 style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--text-primary)", marginTop: "0.1rem" }}>
                {formattedSelectedDayLabel}
              </h3>
            </div>
            <button onClick={() => setSelectedDay(null)} style={{ color: "var(--text-secondary)", cursor: "pointer" }}>
              <X size={20} />
            </button>
          </div>

          <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {selectedDayTasksTree.length === 0 ? (
              <div style={{ color: "var(--text-muted)", fontSize: "0.9rem", textAlign: "center", marginTop: "2rem" }}>
                No separate daily tasks scheduled for {formattedSelectedDayLabel}.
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

      {/* Task Creation & Edit Modal */}
      <TaskFormModal
        isOpen={isTaskModalOpen}
        onClose={() => {
          setIsTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSuccess={loadTasks}
        defaultScope="daily"
        editingTask={editingTask}
      />

      {/* Delete Task Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(taskToDelete)}
        title="Delete Task"
        message={`Are you sure you want to delete "${taskToDelete?.title}"?`}
        onConfirm={handleDeleteTask}
        onCancel={() => setTaskToDelete(null)}
      />
    </div>
  );
}
