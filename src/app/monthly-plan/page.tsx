"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState, useMemo } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Layers,
  CheckCircle2,
  Calendar as CalendarIcon,
} from "lucide-react";
import { soundManager } from "@/lib/sounds";
import { buildTaskTree, TaskRecord, TaskTreeNode } from "@/lib/task-tree";

export default function MonthlyPlanPage() {
  const [tasksList, setTasksList] = useState<TaskRecord[]>([]);
  const [selectedTaskToPlan, setSelectedTaskToPlan] = useState<TaskRecord | null>(null);
  const [currentDate, setCurrentDate] = useState(new Date());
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

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Days in month calculation
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay();

  const monthName = currentDate.toLocaleString("default", { month: "long" });

  const taskTree = useMemo(() => {
    return buildTaskTree(tasksList);
  }, [tasksList]);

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

  const handleAssignTaskToDate = async (task: TaskRecord, dateStr: string) => {
    soundManager.playClick();
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dueDate: dateStr }),
      });
      if (res.ok) {
        setSelectedTaskToPlan(null);
        loadTasks();
      }
    } catch (err) {
      soundManager.playError();
    }
  };

  // Auto-spread unscheduled subtasks of a parent across remaining days in month
  const handleAutoSpread = async (parentTaskNode: TaskTreeNode) => {
    soundManager.playWhoosh();
    // Gather all leaf subtasks
    const leafSubtasks: TaskTreeNode[] = [];

    function collectSubtasks(node: TaskTreeNode) {
      if (node.children.length === 0) {
        leafSubtasks.push(node);
      } else {
        node.children.forEach(collectSubtasks);
      }
    }

    parentTaskNode.children.forEach(collectSubtasks);

    if (leafSubtasks.length === 0) return;

    const today = new Date();
    const startDay = today.getMonth() === month ? today.getDate() : 1;
    const remainingDays = daysInMonth - startDay + 1;

    if (remainingDays <= 0) return;

    const step = Math.max(1, Math.floor(remainingDays / leafSubtasks.length));

    for (let i = 0; i < leafSubtasks.length; i++) {
      const dayNum = Math.min(daysInMonth, startDay + i * step);
      const formattedMonth = String(month + 1).padStart(2, "0");
      const formattedDay = String(dayNum).padStart(2, "0");
      const dateStr = `${year}-${formattedMonth}-${formattedDay}`;

      await fetch(`/api/tasks/${leafSubtasks[i].id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dueDate: dateStr }),
      });
    }

    soundManager.playAchievement();
    loadTasks();
  };

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
        <div>
          <h2 style={{ fontSize: "1.75rem", fontWeight: 700 }}>Monthly Task Planning</h2>
          <p style={{ color: "var(--text-secondary)", marginTop: "0.25rem" }}>
            Sketch project subtasks & assign them to monthly schedule
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <button
            onClick={() => {
              soundManager.playClick();
              setCurrentDate(new Date(year, month - 1, 1));
            }}
            style={{ padding: "0.5rem", borderRadius: "6px", backgroundColor: "var(--bg-card)" }}
          >
            <ChevronLeft size={20} />
          </button>
          <span style={{ fontSize: "1.1rem", fontWeight: 600 }}>
            {monthName} {year}
          </span>
          <button
            onClick={() => {
              soundManager.playClick();
              setCurrentDate(new Date(year, month + 1, 1));
            }}
            style={{ padding: "0.5rem", borderRadius: "6px", backgroundColor: "var(--bg-card)" }}
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      {selectedTaskToPlan && (
        <div
          style={{
            backgroundColor: "rgba(99, 102, 241, 0.15)",
            border: "1px solid var(--accent-primary)",
            padding: "0.75rem 1.25rem",
            borderRadius: "8px",
            marginBottom: "1.5rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div>
            <strong>Selected Subtask:</strong> {selectedTaskToPlan.title} — Click any calendar day below to set due date!
          </div>
          <button
            onClick={() => setSelectedTaskToPlan(null)}
            style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}
          >
            Cancel Selection
          </button>
        </div>
      )}

      {/* Main Layout Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "320px 1fr", gap: "1.5rem" }}>
        {/* Left Subtask Picker Sidebar */}
        <div
          style={{
            backgroundColor: "var(--bg-card)",
            borderRadius: "12px",
            padding: "1.25rem",
            border: "1px solid var(--border-color)",
            maxHeight: "750px",
            overflowY: "auto",
          }}
        >
          <h3 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Layers size={18} /> Project Subtask Picker
          </h3>
          <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginBottom: "1rem" }}>
            Select a subtask to schedule, or click auto-spread to auto-schedule across month:
          </p>

          {taskTree.length === 0 ? (
            <div style={{ fontSize: "0.85rem", color: "var(--text-muted)", padding: "1rem 0" }}>
              No project task trees created yet. Create a big task on Today view first!
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {taskTree.map((treeNode) => (
                <div
                  key={treeNode.id}
                  style={{
                    backgroundColor: "var(--bg-primary)",
                    borderRadius: "8px",
                    padding: "0.85rem",
                    border: "1px solid var(--border-color)",
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: "0.9rem", marginBottom: "0.5rem" }}>
                    {treeNode.title}
                  </div>

                  {/* Auto spread button */}
                  {treeNode.children.length > 0 && (
                    <button
                      onClick={() => handleAutoSpread(treeNode)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.35rem",
                        fontSize: "0.75rem",
                        color: "var(--accent-primary)",
                        backgroundColor: "rgba(99, 102, 241, 0.1)",
                        padding: "0.3rem 0.6rem",
                        borderRadius: "4px",
                        marginBottom: "0.75rem",
                        fontWeight: 600,
                      }}
                    >
                      <Sparkles size={14} /> Auto-Spread Across Month
                    </button>
                  )}

                  {/* Render Subtasks */}
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", paddingLeft: "0.5rem" }}>
                    {treeNode.children.map((sub) => (
                      <div
                        key={sub.id}
                        onClick={() => {
                          soundManager.playClick();
                          setSelectedTaskToPlan(sub);
                        }}
                        style={{
                          padding: "0.45rem 0.65rem",
                          borderRadius: "6px",
                          backgroundColor:
                            selectedTaskToPlan?.id === sub.id
                              ? "var(--accent-primary)"
                              : "var(--bg-card)",
                          color: selectedTaskToPlan?.id === sub.id ? "#fff" : "var(--text-primary)",
                          fontSize: "0.8rem",
                          cursor: "pointer",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <span style={{ textDecoration: sub.completed ? "line-through" : "none" }}>
                          ↳ {sub.title}
                        </span>
                        <span style={{ fontSize: "0.7rem", opacity: 0.7 }}>
                          {sub.dueDate ? sub.dueDate.split("-").slice(1).join("/") : "Unscheduled"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Month Calendar Grid */}
        <div
          style={{
            backgroundColor: "var(--bg-card)",
            borderRadius: "12px",
            padding: "1.25rem",
            border: "1px solid var(--border-color)",
          }}
        >
          {/* Day Header */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(7, 1fr)",
              textAlign: "center",
              fontWeight: 600,
              fontSize: "0.85rem",
              color: "var(--text-secondary)",
              marginBottom: "0.75rem",
            }}
          >
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <div key={day} style={{ padding: "0.5rem" }}>
                {day}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "0.5rem" }}>
            {/* Empty slots before day 1 */}
            {Array.from({ length: firstDayOfWeek }).map((_, idx) => (
              <div key={`empty-${idx}`} style={{ minHeight: "90px", opacity: 0.2 }} />
            ))}

            {/* Calendar Days */}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const formattedMonth = String(month + 1).padStart(2, "0");
              const formattedDay = String(dayNum).padStart(2, "0");
              const dateStr = `${year}-${formattedMonth}-${formattedDay}`;

              const dayTasks = tasksByDay.get(dateStr) || [];
              const isToday =
                new Date().toISOString().split("T")[0] === dateStr;

              return (
                <div
                  key={dateStr}
                  onClick={() => {
                    if (selectedTaskToPlan) {
                      handleAssignTaskToDate(selectedTaskToPlan, dateStr);
                    }
                  }}
                  style={{
                    minHeight: "90px",
                    backgroundColor: isToday ? "rgba(99, 102, 241, 0.1)" : "var(--bg-primary)",
                    border: `1px solid ${
                      isToday ? "var(--accent-primary)" : "var(--border-color)"
                    }`,
                    borderRadius: "8px",
                    padding: "0.4rem",
                    display: "flex",
                    flexDirection: "column",
                    cursor: selectedTaskToPlan ? "pointer" : "default",
                    transition: "all 0.15s ease",
                  }}
                >
                  <div
                    style={{
                      fontSize: "0.8rem",
                      fontWeight: isToday ? 700 : 500,
                      color: isToday ? "var(--accent-primary)" : "var(--text-secondary)",
                      marginBottom: "0.25rem",
                    }}
                  >
                    {dayNum}
                  </div>

                  {/* Planned tasks for this day */}
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "0.2rem", overflowY: "auto" }}>
                    {dayTasks.map((t) => (
                      <div
                        key={t.id}
                        style={{
                          fontSize: "0.7rem",
                          padding: "0.2rem 0.4rem",
                          borderRadius: "4px",
                          backgroundColor: t.completed ? "rgba(16, 185, 129, 0.2)" : "rgba(255, 255, 255, 0.08)",
                          color: t.completed ? "var(--accent-success)" : "var(--text-primary)",
                          textDecoration: t.completed ? "line-through" : "none",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {t.title}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
