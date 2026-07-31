"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState, useMemo } from "react";
import {
  Calendar,
  Target,
  Plus,
  Edit3,
  Trash2,
  FileText,
} from "lucide-react";
import { soundManager } from "@/lib/sounds";
import { TaskRecord } from "@/lib/task-tree";
import TaskFormModal from "@/components/tasks/TaskFormModal";
import ConfirmDialog from "@/components/ConfirmDialog";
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
  const [editingTask, setEditingTask] = useState<TaskRecord | null>(null);
  const [taskToDelete, setTaskToDelete] = useState<TaskRecord | null>(null);
  const [selectedYearTab, setSelectedYearTab] = useState("3rd-year");
  const [isNotesOpen, setIsNotesOpen] = useState(false);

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
  const timelineStart = activeTimeline.startDate.getTime();
  const timelineEnd = activeTimeline.endDate.getTime();
  const totalDuration = timelineEnd - timelineStart;

  // Month labels for Gantt axis
  const ganttMonths = useMemo(() => {
    const months: { label: string; date: Date }[] = [];
    const d = new Date(activeTimeline.startDate);
    while (d <= activeTimeline.endDate) {
      months.push({
        label: `${MONTH_NAMES_SHORT[d.getMonth()]} '${d.getFullYear().toString().slice(-2)}`,
        date: new Date(d),
      });
      d.setMonth(d.getMonth() + 1);
    }
    return months;
  }, [selectedYearTab]);

  const handleDeleteTaskConfirm = async () => {
    if (!taskToDelete) return;
    soundManager.playClick();
    try {
      const res = await fetch(`/api/tasks/${taskToDelete.id}`, { method: "DELETE" });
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

  // Calculate bar position % for a task in the Gantt
  const getTaskGanttBar = (task: TaskRecord) => {
    const createdDate = new Date(task.createdAt);
    const dueDate = task.dueDate ? new Date(task.dueDate) : activeTimeline.endDate;

    const startPct = Math.max(0, Math.min(100, ((createdDate.getTime() - timelineStart) / totalDuration) * 100));
    const endPct = Math.max(0, Math.min(100, ((dueDate.getTime() - timelineStart) / totalDuration) * 100));
    const width = Math.max(4, endPct - startPct);

    return { left: `${startPct}%`, width: `${width}%` };
  };

  // Today marker position
  const now = new Date();
  const elapsed = Math.max(0, Math.min(now.getTime() - timelineStart, totalDuration));
  const todayPct = Math.max(0, Math.min(100, (elapsed / totalDuration) * 100));

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
        <div>
          <h2 style={{ fontSize: "1.75rem", fontWeight: 900, letterSpacing: "-0.03em" }}>
            Yearly Goals Roadmap
          </h2>
          <p style={{ color: "var(--text-secondary)", marginTop: "0.2rem", fontSize: "0.9rem" }}>
            Academic year target Gantt chart · Visualizing long-term objectives
          </p>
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
            <span>Yearly Notes</span>
          </button>

          <button
            onClick={() => {
              soundManager.playWhoosh();
              setEditingTask(null);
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
            Add Goal
          </button>
        </div>
      </div>

      {/* Year Tabs */}
      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1.5rem" }}>
        {YEAR_TIMELINES.map((yt) => {
          const startLabel = `${MONTH_NAMES_SHORT[yt.startDate.getMonth()]} '${yt.startDate.getFullYear().toString().slice(-2)}`;
          const endLabel = `${MONTH_NAMES_SHORT[yt.endDate.getMonth()]} '${yt.endDate.getFullYear().toString().slice(-2)}`;
          return (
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
                cursor: "pointer",
              }}
            >
              {yt.label} ({startLabel} → {endLabel})
            </button>
          );
        })}
      </div>

      {loading ? (
        <div style={{ color: "var(--text-muted)", padding: "2rem 0" }}>Loading yearly goals roadmap...</div>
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
          <h3 style={{ fontSize: "1.15rem", fontWeight: 800, marginBottom: "0.5rem" }}>No yearly goals set yet</h3>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>
            Click "Add Goal" to set your targets for {activeTimeline.label}.
          </p>
        </div>
      ) : (
        /* Standard Gantt Chart */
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
                width: "180px",
                minWidth: "180px",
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
              SECTION / AREA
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
                  minHeight: "54px",
                }}
              >
                {/* Section / Life Area Info */}
                <div
                  style={{
                    width: "180px",
                    minWidth: "180px",
                    padding: "0.65rem 0.85rem",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "0.5rem",
                    borderRight: "1px solid var(--border-subtle)",
                    backgroundColor: "var(--bg-card)",
                  }}
                >
                  <span
                    style={{
                      fontSize: "0.75rem",
                      fontWeight: 800,
                      color: taskColor,
                      backgroundColor: `${taskColor}15`,
                      border: `1px solid ${taskColor}40`,
                      padding: "0.25rem 0.55rem",
                      borderRadius: "6px",
                      textTransform: "capitalize",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {task.lifeArea}
                  </span>

                  {/* Actions */}
                  <div style={{ display: "flex", gap: "0.2rem" }}>
                    <button
                      onClick={() => {
                        soundManager.playClick();
                        setEditingTask(task);
                        setIsModalOpen(true);
                      }}
                      title="Edit Goal"
                      style={{
                        padding: "0.2rem",
                        borderRadius: "4px",
                        backgroundColor: "transparent",
                        border: "none",
                        color: "var(--text-muted)",
                        cursor: "pointer",
                      }}
                    >
                      <Edit3 size={13} />
                    </button>
                    <button
                      onClick={() => {
                        soundManager.playClick();
                        setTaskToDelete(task);
                      }}
                      title="Delete Goal"
                      style={{
                        padding: "0.2rem",
                        borderRadius: "4px",
                        backgroundColor: "transparent",
                        border: "none",
                        color: "#ffb3ad",
                        cursor: "pointer",
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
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
                  {todayPct > 0 && todayPct < 100 && (
                    <div
                      style={{
                        position: "absolute",
                        left: `${todayPct}%`,
                        top: 0,
                        bottom: 0,
                        width: "2px",
                        backgroundColor: "var(--accent-red)",
                        zIndex: 3,
                      }}
                      title="Current Date"
                    />
                  )}

                  {/* Goal Gantt Target Bar */}
                  <div
                    style={{
                      position: "absolute",
                      top: "50%",
                      transform: "translateY(-50%)",
                      left: bar.left,
                      width: bar.width,
                      height: "28px",
                      backgroundColor: `${taskColor}30`,
                      border: `2px solid ${taskColor}`,
                      borderRadius: "6px",
                      zIndex: 2,
                      display: "flex",
                      alignItems: "center",
                      padding: "0 0.65rem",
                      overflow: "hidden",
                    }}
                    title={`${task.title} (${task.lifeArea})`}
                  >
                    <span style={{ fontSize: "0.78rem", fontWeight: 800, color: "#fff", whiteSpace: "nowrap" }}>
                      {task.title}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Task Modal for Adding & Editing Yearly Goals */}
      {isModalOpen && (
        <TaskFormModal
          isOpen={isModalOpen}
          defaultScope="yearly"
          editingTask={editingTask}
          onClose={() => {
            setIsModalOpen(false);
            setEditingTask(null);
          }}
          onSuccess={() => {
            loadTasks();
            setIsModalOpen(false);
            setEditingTask(null);
          }}
        />
      )}

      {/* Delete Goal Confirmation */}
      <ConfirmDialog
        isOpen={!!taskToDelete}
        title="Delete Yearly Goal"
        message={`Are you sure you want to remove the goal "${taskToDelete?.title}" from your roadmap?`}
        confirmLabel="Delete Goal"
        onConfirm={handleDeleteTaskConfirm}
        onCancel={() => setTaskToDelete(null)}
      />

      {/* Yearly Notes Slide-in Right Sidebar Drawer */}
      <NotesSidebar
        isOpen={isNotesOpen}
        scopeType="yearly"
        scopeKey={selectedYearTab}
        title={`Yearly Notes (${selectedYearTab.toUpperCase()})`}
        subtitle="Record strategic roadmap notes and long-term aims"
        onClose={() => setIsNotesOpen(false)}
      />
    </div>
  );
}
