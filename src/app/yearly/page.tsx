"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState, useMemo } from "react";
import {
  Calendar,
  Target,
  Plus,
  Clock,
  CheckCircle2,
  Flame,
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

interface YearTimeline {
  id: string;
  label: string;
  startDate: Date;
  endDate: Date;
}

const YEAR_TIMELINES: YearTimeline[] = [
  {
    id: "3rd-year",
    label: "3rd Year",
    startDate: new Date(2026, 7, 1), // Aug 1 2026
    endDate: new Date(2027, 6, 31),  // Jul 31 2027
  },
  {
    id: "4th-year",
    label: "4th Year",
    startDate: new Date(2027, 7, 1), // Aug 1 2027
    endDate: new Date(2028, 6, 31),  // Jul 31 2028
  },
];

export default function YearlyPage() {
  const [allTasks, setAllTasks] = useState<TaskRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedYearTab, setSelectedYearTab] = useState("3rd-year");

  const loadTasks = async () => {
    try {
      const res = await fetch("/api/tasks");
      const data = await res.json();
      if (Array.isArray(data)) setAllTasks(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, []);

  // Filter yearly tasks
  const yearlyTasks = useMemo(() => {
    return allTasks.filter(
      (t) => t.taskScope === "yearly" && t.yearScope === selectedYearTab
    );
  }, [allTasks, selectedYearTab]);

  const activeTimeline = YEAR_TIMELINES.find((t) => t.id === selectedYearTab)!;

  // Timeline progress
  const now = new Date();
  const timelineStart = activeTimeline.startDate.getTime();
  const timelineEnd = activeTimeline.endDate.getTime();
  const totalDuration = timelineEnd - timelineStart;
  const elapsed = Math.max(0, Math.min(now.getTime() - timelineStart, totalDuration));
  const timelineProgress = Math.round((elapsed / totalDuration) * 100);
  const daysRemaining = Math.max(0, Math.ceil((timelineEnd - now.getTime()) / (1000 * 60 * 60 * 24)));
  const totalDays = Math.ceil(totalDuration / (1000 * 60 * 60 * 24));

  // Completion stats
  const completedCount = yearlyTasks.filter((t) => t.completed).length;
  const totalCount = yearlyTasks.length;
  const completionPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  // Month labels for Gantt axis
  const ganttMonths = useMemo(() => {
    const months: { label: string; date: Date }[] = [];
    const d = new Date(activeTimeline.startDate);
    while (d <= activeTimeline.endDate) {
      months.push({
        label: d.toLocaleString("default", { month: "short" }),
        date: new Date(d),
      });
      d.setMonth(d.getMonth() + 1);
    }
    return months;
  }, [selectedYearTab]);

  const handleToggleTask = async (task: TaskRecord) => {
    soundManager.playClick();
    try {
      await fetch("/api/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId: task.id }),
      });
      soundManager.playCompletion();
      loadTasks();
    } catch (err) {
      soundManager.playError();
    }
  };

  // Calculate bar position % for a task in the Gantt
  const getTaskGanttBar = (task: TaskRecord) => {
    const createdDate = new Date(task.createdAt);
    const dueDate = task.dueDate ? new Date(task.dueDate) : activeTimeline.endDate;

    const startPct = Math.max(0, Math.min(100, ((createdDate.getTime() - timelineStart) / totalDuration) * 100));
    const endPct = Math.max(0, Math.min(100, ((dueDate.getTime() - timelineStart) / totalDuration) * 100));
    const width = Math.max(2, endPct - startPct);

    return { left: `${startPct}%`, width: `${width}%` };
  };

  // Today marker position
  const todayPct = Math.max(0, Math.min(100, (elapsed / totalDuration) * 100));

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "2rem" }}>
        <div>
          <h2 style={{ fontSize: "1.75rem", fontWeight: 900, letterSpacing: "-0.03em" }}>
            Yearly Goals Timeline
          </h2>
          <p style={{ color: "var(--text-secondary)", marginTop: "0.2rem", fontSize: "0.9rem" }}>
            Academic year Gantt overview · {daysRemaining} days remaining
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          {/* Completion Stat */}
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
            <Target size={14} style={{ color: "var(--accent-green)" }} />
            <span style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 700 }}>DONE</span>
            <span style={{ fontSize: "1.1rem", fontWeight: 900, color: "var(--accent-green)" }}>
              {completedCount}/{totalCount}
            </span>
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
            Add Goal
          </button>
        </div>
      </div>

      {/* Year Tabs */}
      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1.75rem" }}>
        {YEAR_TIMELINES.map((yt) => (
          <button
            key={yt.id}
            onClick={() => {
              soundManager.playClick();
              setSelectedYearTab(yt.id);
            }}
            style={{
              padding: "0.6rem 1.25rem",
              borderRadius: "10px",
              fontSize: "0.88rem",
              fontWeight: 800,
              backgroundColor: selectedYearTab === yt.id ? "var(--accent-blue)" : "var(--bg-card)",
              color: selectedYearTab === yt.id ? "#00285d" : "var(--text-secondary)",
              border: selectedYearTab === yt.id ? "none" : "1px solid var(--border-subtle)",
            }}
          >
            {yt.label} ({yt.startDate.toLocaleString("default", { month: "short", year: "2-digit" })} → {yt.endDate.toLocaleString("default", { month: "short", year: "2-digit" })})
          </button>
        ))}
      </div>

      {/* Timeline Progress Bar */}
      <div
        style={{
          backgroundColor: "var(--bg-card)",
          borderRadius: "16px",
          padding: "1.25rem 1.5rem",
          border: "1px solid var(--border-subtle)",
          marginBottom: "1.5rem",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
          <span style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase" }}>
            ACADEMIC YEAR PROGRESS
          </span>
          <span style={{ fontSize: "0.85rem", fontWeight: 800, color: "var(--accent-blue)" }}>
            {timelineProgress}% · Day {Math.ceil(elapsed / (1000 * 60 * 60 * 24))} of {totalDays}
          </span>
        </div>
        <div style={{ width: "100%", height: "10px", backgroundColor: "var(--bg-primary)", borderRadius: "5px", overflow: "hidden" }}>
          <div
            style={{
              width: `${timelineProgress}%`,
              height: "100%",
              backgroundColor: "var(--accent-blue)",
              borderRadius: "5px",
              transition: "width 0.5s ease",
              boxShadow: "0 0 12px rgba(77, 142, 255, 0.5)",
            }}
          />
        </div>
      </div>

      {loading ? (
        <div style={{ color: "var(--text-muted)", padding: "2rem 0" }}>Loading yearly goals...</div>
      ) : yearlyTasks.length === 0 ? (
        <div
          style={{
            backgroundColor: "var(--bg-card)",
            borderRadius: "16px",
            padding: "3rem",
            border: "1px solid var(--border-subtle)",
            textAlign: "center",
          }}
        >
          <Target size={48} style={{ color: "var(--text-muted)", margin: "0 auto 1rem" }} />
          <h3 style={{ fontSize: "1.15rem", fontWeight: 800, marginBottom: "0.5rem" }}>No yearly goals yet</h3>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>
            Click "Add Goal" to set your first academic year objective.
          </p>
        </div>
      ) : (
        /* Gantt Chart */
        <div
          style={{
            backgroundColor: "var(--bg-card)",
            borderRadius: "16px",
            border: "1px solid var(--border-subtle)",
            overflow: "hidden",
          }}
        >
          {/* Month Headers */}
          <div style={{ display: "flex", borderBottom: "1px solid var(--border-subtle)", position: "relative" }}>
            <div
              style={{
                width: "220px",
                minWidth: "220px",
                padding: "0.75rem 1rem",
                fontSize: "0.72rem",
                fontWeight: 700,
                color: "var(--text-muted)",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                backgroundColor: "var(--bg-card-high)",
                borderRight: "1px solid var(--border-subtle)",
              }}
            >
              GOAL
            </div>
            <div style={{ flex: 1, display: "flex", position: "relative" }}>
              {ganttMonths.map((m, idx) => (
                <div
                  key={idx}
                  style={{
                    flex: 1,
                    padding: "0.75rem 0.25rem",
                    textAlign: "center",
                    fontSize: "0.72rem",
                    fontWeight: 700,
                    color: "var(--text-muted)",
                    backgroundColor: "var(--bg-card-high)",
                    borderRight: idx < ganttMonths.length - 1 ? "1px solid var(--border-subtle)" : "none",
                  }}
                >
                  {m.label}
                </div>
              ))}
            </div>
          </div>

          {/* Task Rows */}
          {yearlyTasks.map((task) => {
            const taskColor = AREA_COLORS[task.lifeArea] || "#4d8eff";
            const bar = getTaskGanttBar(task);

            return (
              <div
                key={task.id}
                style={{
                  display: "flex",
                  borderBottom: "1px solid var(--border-subtle)",
                  minHeight: "56px",
                }}
              >
                {/* Task Name */}
                <div
                  style={{
                    width: "220px",
                    minWidth: "220px",
                    padding: "0.65rem 1rem",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.6rem",
                    borderRight: "1px solid var(--border-subtle)",
                    backgroundColor: "var(--bg-card)",
                  }}
                >
                  <input
                    type="checkbox"
                    className="checkbox-custom"
                    style={{ width: "18px", height: "18px" }}
                    checked={task.completed}
                    onClick={() => handleToggleTask(task)}
                    readOnly
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: "0.85rem",
                        fontWeight: 700,
                        color: task.completed ? "var(--text-muted)" : "var(--text-primary)",
                        textDecoration: task.completed ? "line-through" : "none",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {task.title}
                    </div>
                    <div style={{ fontSize: "0.68rem", color: taskColor, fontWeight: 600, marginTop: "1px" }}>
                      {task.lifeArea}
                    </div>
                  </div>
                </div>

                {/* Gantt Bar Area */}
                <div style={{ flex: 1, position: "relative", backgroundColor: "var(--bg-card)" }}>
                  {/* Month grid lines */}
                  <div style={{ position: "absolute", inset: 0, display: "flex" }}>
                    {ganttMonths.map((_, idx) => (
                      <div
                        key={idx}
                        style={{
                          flex: 1,
                          borderRight: idx < ganttMonths.length - 1 ? "1px solid var(--border-subtle)" : "none",
                        }}
                      />
                    ))}
                  </div>

                  {/* Today marker */}
                  <div
                    style={{
                      position: "absolute",
                      left: `${todayPct}%`,
                      top: 0,
                      bottom: 0,
                      width: "2px",
                      backgroundColor: "var(--accent-red)",
                      zIndex: 3,
                      boxShadow: "0 0 6px rgba(255, 179, 173, 0.6)",
                    }}
                  />

                  {/* Task Bar */}
                  <div
                    style={{
                      position: "absolute",
                      top: "50%",
                      transform: "translateY(-50%)",
                      left: bar.left,
                      width: bar.width,
                      height: "24px",
                      backgroundColor: task.completed ? `${taskColor}40` : `${taskColor}30`,
                      border: `2px solid ${taskColor}`,
                      borderRadius: "6px",
                      zIndex: 2,
                      boxShadow: task.completed ? "none" : `0 0 10px ${taskColor}30`,
                      display: "flex",
                      alignItems: "center",
                      paddingLeft: "0.4rem",
                      overflow: "hidden",
                    }}
                  >
                    {task.completed && (
                      <CheckCircle2 size={14} style={{ color: taskColor, flexShrink: 0 }} />
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      {isModalOpen && (
        <TaskFormModal
          isOpen={isModalOpen}
          defaultScope="yearly"
          onClose={() => setIsModalOpen(false)}
          onSuccess={() => loadTasks()}
        />
      )}
    </div>
  );
}
