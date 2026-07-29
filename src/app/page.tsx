"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState, useMemo } from "react";
import {
  BookOpen,
  Dumbbell,
  Terminal,
  Briefcase,
  Plus,
  Zap,
  CheckCircle2,
  ChevronDown,
  Flame,
} from "lucide-react";
import { soundManager } from "@/lib/sounds";
import { TaskRecord, buildTaskTree } from "@/lib/task-tree";
import TaskFormModal from "@/components/tasks/TaskFormModal";

interface LifeCategory {
  id: string;
  name: string;
  icon: any;
  color: string;
  bgColor: string;
  borderColor: string;
  glowClass: string;
}

const CATEGORIES: LifeCategory[] = [
  {
    id: "study",
    name: "Deep Study",
    icon: BookOpen,
    color: "#4d8eff",
    bgColor: "rgba(77, 142, 255, 0.1)",
    borderColor: "rgba(77, 142, 255, 0.3)",
    glowClass: "task-glow-study",
  },
  {
    id: "gym",
    name: "Physical Training",
    icon: Dumbbell,
    color: "#ffb3ad",
    bgColor: "rgba(255, 179, 173, 0.1)",
    borderColor: "rgba(255, 179, 173, 0.3)",
    glowClass: "task-glow-gym",
  },
  {
    id: "coding",
    name: "Engineering & Output",
    icon: Terminal,
    color: "#4ae176",
    bgColor: "rgba(74, 225, 118, 0.1)",
    borderColor: "rgba(74, 225, 118, 0.3)",
    glowClass: "task-glow-coding",
  },
  {
    id: "career",
    name: "Career & Ambition",
    icon: Briefcase,
    color: "#8b5cf6",
    bgColor: "rgba(139, 92, 246, 0.1)",
    borderColor: "rgba(139, 92, 246, 0.3)",
    glowClass: "task-glow-career",
  },
];

export default function TodayPage() {
  const [tasksList, setTasksList] = useState<TaskRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [floatingXPs, setFloatingXPs] = useState<{ id: string; text: string; x: number; y: number }[]>([]);

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskRecord | null>(null);
  const [parentForSubtask, setParentForSubtask] = useState<TaskRecord | null>(null);

  const loadTasks = async () => {
    try {
      const res = await fetch("/api/tasks");
      const data = await res.json();
      if (Array.isArray(data)) setTasksList(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, []);

  const taskTree = useMemo(() => {
    return buildTaskTree(tasksList);
  }, [tasksList]);

  // Active top-level tasks (uncompleted)
  const activeTasks = useMemo(() => {
    return taskTree.filter((t) => !t.completed);
  }, [taskTree]);

  // Completed tasks
  const completedTasks = useMemo(() => {
    return tasksList.filter((t) => t.completed);
  }, [tasksList]);

  // Daily capacity completion %
  const completionPercentage = useMemo(() => {
    if (tasksList.length === 0) return 0;
    return Math.round((completedTasks.length / tasksList.length) * 100);
  }, [tasksList, completedTasks]);

  const handleToggleTask = async (e: React.MouseEvent, task: TaskRecord) => {
    soundManager.playClick();

    // Floating XP effect
    const rect = e.currentTarget.getBoundingClientRect();
    const newXp = {
      id: `${Date.now()}-${Math.random()}`,
      text: "+15 XP",
      x: rect.right - 80,
      y: rect.top + 10,
    };
    setFloatingXPs((prev) => [...prev, newXp]);
    setTimeout(() => {
      setFloatingXPs((prev) => prev.filter((item) => item.id !== newXp.id));
    }, 700);

    try {
      const res = await fetch("/api/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId: task.id }),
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
      {/* Floating XP Elements */}
      {floatingXPs.map((xp) => (
        <div key={xp.id} className="floating-xp" style={{ left: xp.x, top: xp.y }}>
          {xp.text}
        </div>
      ))}

      {/* Header Bar */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
        <div>
          <h2 style={{ fontSize: "1.75rem", fontWeight: 800, letterSpacing: "-0.03em" }}>
            Today's Mission Matrix
          </h2>
          <p style={{ color: "var(--text-secondary)", marginTop: "0.2rem", fontSize: "0.9rem" }}>
            Categorized focus areas with real-time subtask decomposition
          </p>
        </div>

        <button
          onClick={() => {
            soundManager.playWhoosh();
            setEditingTask(null);
            setParentForSubtask(null);
            setIsModalOpen(true);
          }}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            backgroundColor: "var(--accent-blue)",
            color: "#00285d",
            padding: "0.65rem 1.25rem",
            borderRadius: "10px",
            fontWeight: 700,
            boxShadow: "0 4px 15px rgba(77, 142, 255, 0.25)",
          }}
        >
          <Plus size={18} />
          <span>New Mission</span>
        </button>
      </div>

      {loading ? (
        <div style={{ color: "var(--text-muted)", padding: "2rem 0" }}>Loading missions...</div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(12, 1fr)", gap: "1.5rem" }}>
          {/* Left Column (Primary Focus - 8 cols) */}
          <div style={{ gridColumn: "span 8", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            {CATEGORIES.slice(0, 2).map((cat) => {
              const Icon = cat.icon;
              const catTasks = activeTasks.filter(
                (t) => (t.lifeArea || "study").toLowerCase() === cat.id || cat.id === "study"
              );

              return (
                <section
                  key={cat.id}
                  style={{
                    backgroundColor: "var(--bg-card)",
                    borderRadius: "16px",
                    padding: "1.5rem",
                    border: "1px solid var(--border-subtle)",
                    position: "relative",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "4px",
                      height: "100%",
                      backgroundColor: cat.color,
                      boxShadow: `0 0 15px ${cat.color}`,
                    }}
                  />

                  {/* Section Title */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                      <div style={{ padding: "0.5rem", backgroundColor: cat.bgColor, borderRadius: "10px", color: cat.color }}>
                        <Icon size={20} />
                      </div>
                      <h3 style={{ fontSize: "1.15rem", fontWeight: 800 }}>{cat.name}</h3>
                    </div>
                    <span style={{ fontSize: "0.8rem", color: "var(--text-muted)", fontWeight: 600 }}>
                      {catTasks.length} active
                    </span>
                  </div>

                  {/* Task List */}
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                    {catTasks.length === 0 ? (
                      <div style={{ fontSize: "0.85rem", color: "var(--text-muted)", padding: "0.5rem 0" }}>
                        No active tasks in this sector.
                      </div>
                    ) : (
                      catTasks.map((task) => (
                        <div
                          key={task.id}
                          className={`task-card ${cat.glowClass}`}
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            padding: "1rem",
                            backgroundColor: "var(--bg-card-high)",
                            borderRadius: "12px",
                            border: "1px solid var(--border-subtle)",
                            transition: "all 0.2s ease",
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", flex: 1 }}>
                              <input
                                type="checkbox"
                                className="checkbox-custom"
                                checked={task.completed}
                                onClick={(e) => handleToggleTask(e, task)}
                                readOnly
                              />

                              <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>{task.title}</div>

                                {/* Progress bar for parent tasks */}
                                {task.children.length > 0 && (
                                  <div style={{ marginTop: "0.4rem", maxWidth: "240px" }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.72rem", color: "var(--text-muted)", marginBottom: "0.2rem" }}>
                                      <span>Progress</span>
                                      <span>{task.progressPercentage}% ({task.completedChildrenCount}/{task.totalChildrenCount})</span>
                                    </div>
                                    <div style={{ width: "100%", height: "6px", backgroundColor: "var(--bg-primary)", borderRadius: "3px", overflow: "hidden" }}>
                                      <div style={{ width: `${task.progressPercentage}%`, height: "100%", backgroundColor: cat.color, transition: "width 0.3s ease" }} />
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Subtask Add Button */}
                            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                              {task.streakCount > 0 && (
                                <div
                                  style={{
                                    backgroundColor: "rgba(255, 179, 173, 0.15)",
                                    color: "var(--accent-red)",
                                    padding: "0.2rem 0.5rem",
                                    borderRadius: "6px",
                                    fontSize: "0.75rem",
                                    fontWeight: 700,
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "0.25rem",
                                  }}
                                >
                                  🔥 {task.streakCount}
                                </div>
                              )}

                              <button
                                onClick={() => {
                                  soundManager.playWhoosh();
                                  setParentForSubtask(task);
                                  setEditingTask(null);
                                  setIsModalOpen(true);
                                }}
                                style={{
                                  fontSize: "0.75rem",
                                  padding: "0.3rem 0.6rem",
                                  borderRadius: "6px",
                                  backgroundColor: "var(--bg-card-highest)",
                                  color: "var(--text-secondary)",
                                  fontWeight: 600,
                                }}
                              >
                                + Subpart
                              </button>
                            </div>
                          </div>

                          {/* Nested Subtasks Render */}
                          {task.children.length > 0 && (
                            <div style={{ marginTop: "0.75rem", paddingLeft: "2.25rem", display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                              {task.children.map((sub) => (
                                <div
                                  key={sub.id}
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "0.6rem",
                                    fontSize: "0.85rem",
                                    color: sub.completed ? "var(--text-muted)" : "var(--text-secondary)",
                                  }}
                                >
                                  <input
                                    type="checkbox"
                                    className="checkbox-custom"
                                    style={{ width: "16px", height: "16px" }}
                                    checked={sub.completed}
                                    onClick={(e) => handleToggleTask(e, sub)}
                                    readOnly
                                  />
                                  <span style={{ textDecoration: sub.completed ? "line-through" : "none" }}>
                                    {sub.title}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </section>
              );
            })}
          </div>

          {/* Right Column (Stats & Secondary - 4 cols) */}
          <div style={{ gridColumn: "span 4", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            {/* Category: Engineering/Coding */}
            <section
              style={{
                backgroundColor: "var(--bg-card)",
                borderRadius: "16px",
                padding: "1.5rem",
                border: "1px solid var(--border-subtle)",
                position: "relative",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "4px",
                  height: "100%",
                  backgroundColor: "#4ae176",
                  boxShadow: "0 0 15px #4ae176",
                }}
              />

              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1rem" }}>
                <div style={{ padding: "0.5rem", backgroundColor: "rgba(74, 225, 118, 0.1)", borderRadius: "10px", color: "#4ae176" }}>
                  <Terminal size={18} />
                </div>
                <h3 style={{ fontSize: "1.05rem", fontWeight: 800 }}>Engineering</h3>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                {activeTasks
                  .filter((t) => (t.lifeArea || "").toLowerCase() === "coding")
                  .map((task) => (
                    <div
                      key={task.id}
                      className="task-glow-coding"
                      style={{
                        padding: "0.75rem",
                        backgroundColor: "var(--bg-card-high)",
                        borderRadius: "10px",
                        border: "1px solid var(--border-subtle)",
                        display: "flex",
                        alignItems: "center",
                        gap: "0.6rem",
                        fontSize: "0.85rem",
                      }}
                    >
                      <input
                        type="checkbox"
                        className="checkbox-custom"
                        style={{ width: "18px", height: "18px" }}
                        checked={task.completed}
                        onClick={(e) => handleToggleTask(e, task)}
                        readOnly
                      />
                      <span style={{ fontWeight: 600, flex: 1 }}>{task.title}</span>
                    </div>
                  ))}
              </div>
            </section>

            {/* Daily Capacity Progress Ring Widget */}
            <div
              style={{
                backgroundColor: "var(--bg-card-high)",
                borderRadius: "16px",
                padding: "1.5rem",
                border: "1px solid var(--border-subtle)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
              }}
            >
              <div>
                <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase" }}>
                  DAILY CAPACITY
                </div>
                <div style={{ fontSize: "1.85rem", fontWeight: 900, marginTop: "0.15rem", color: "var(--text-primary)" }}>
                  {completionPercentage}%
                </div>
                <div style={{ fontSize: "0.78rem", color: "var(--accent-primary)", marginTop: "0.15rem", fontWeight: 600 }}>
                  Optimum Zone
                </div>
              </div>

              {/* Circular SVG Progress Ring */}
              <div style={{ position: "relative", width: "64px", height: "64px" }}>
                <svg width="64" height="64" viewBox="0 0 36 36" style={{ transform: "rotate(-90deg)" }}>
                  <circle cx="18" cy="18" r="16" fill="none" stroke="var(--bg-card-highest)" strokeWidth="3" />
                  <circle
                    cx="18"
                    cy="18"
                    r="16"
                    fill="none"
                    stroke="var(--accent-blue)"
                    strokeWidth="3"
                    strokeDasharray="100"
                    strokeDashoffset={100 - completionPercentage}
                    strokeLinecap="round"
                    style={{ transition: "stroke-dashoffset 0.6s ease" }}
                  />
                </svg>
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--accent-blue)" }}>
                  <Zap size={20} />
                </div>
              </div>
            </div>

            {/* Completed Today Feed */}
            <section style={{ backgroundColor: "var(--bg-card)", borderRadius: "16px", padding: "1.25rem", border: "1px solid var(--border-subtle)" }}>
              <h4 style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--text-muted)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.85rem", display: "flex", alignItems: "center", gap: "0.35rem" }}>
                <CheckCircle2 size={14} style={{ color: "var(--accent-green)" }} /> Completed Today ({completedTasks.length})
              </h4>

              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", maxHeight: "220px", overflowY: "auto" }}>
                {completedTasks.map((t) => (
                  <div
                    key={t.id}
                    style={{
                      padding: "0.6rem 0.75rem",
                      backgroundColor: "var(--bg-card-high)",
                      borderRadius: "8px",
                      fontSize: "0.82rem",
                      color: "var(--text-muted)",
                      textDecoration: "line-through",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.5rem",
                      opacity: 0.75,
                    }}
                  >
                    <span>✓</span>
                    <span>{t.title}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* Task Creation / Subtask Modal */}
      {isModalOpen && (
        <TaskFormModal
          isOpen={isModalOpen}
          parentTaskId={parentForSubtask?.id || null}
          onClose={() => setIsModalOpen(false)}
          onSuccess={() => loadTasks()}
        />
      )}
    </div>
  );
}
