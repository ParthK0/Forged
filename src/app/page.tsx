"use client";

import { useState, useMemo, useEffect } from "react";
import {
  LayoutDashboard,
  Plus,
  Zap,
  CheckCircle2,
  Clock,
  Sparkles,
  Award,
  TrendingUp,
  Download,
  Flame,
  Layers,
  Terminal,
} from "lucide-react";
import { soundManager } from "@/lib/sounds";
import { TaskRecord, buildTaskTree } from "@/lib/task-tree";
import TaskFormModal from "@/components/tasks/TaskFormModal";
import { LIFE_AREAS } from "@/lib/constants";
import { useForgedData } from "@/context/ForgedDataContext";

const CATEGORIES = LIFE_AREAS.map((area) => ({
  id: area.id,
  name: area.name,
  icon: area.icon,
  color: area.color,
  bgColor: area.bgColor,
  borderColor: area.bgColor.replace("0.15", "0.3"),
  glowClass: area.glowClass,
}));

export default function DashboardHomePage() {
  const { tasks: tasksList, taskTree, scoreData, loading, refreshData: loadTasks } = useForgedData();
  const [story, setStory] = useState("");
  const [floatingXPs, setFloatingXPs] = useState<{ id: string; text: string; x: number; y: number }[]>([]);

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskRecord | null>(null);
  const [parentForSubtask, setParentForSubtask] = useState<TaskRecord | null>(null);

  // Fetch story summary
  useEffect(() => {
    fetch("/api/story")
      .then((r) => r.json())
      .then((storyData) => {
        if (storyData?.story) setStory(storyData.story);
      })
      .catch(() => {});
  }, []);

  // Active top-level tasks
  const activeTasks = useMemo(() => {
    return taskTree.filter((t) => !t.completed);
  }, [taskTree]);

  // Completed tasks today
  const completedTasks = useMemo(() => {
    return tasksList.filter((t) => t.completed);
  }, [tasksList]);

  // Daily capacity completion percentage
  const completionPercentage = useMemo(() => {
    if (tasksList.length === 0) return 0;
    return Math.round((completedTasks.length / tasksList.length) * 100);
  }, [tasksList, completedTasks]);

  // Project Trees (tasks with subtasks)
  const projectTrees = useMemo(() => {
    return taskTree.filter((node) => node.children && node.children.length > 0);
  }, [taskTree]);

  // Dynamic Energy & Time of Day State
  const timeOfDayState = useMemo(() => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12)
      return { label: "Morning Prime Focus", icon: "🌅", time: "5:00 AM - 12:00 PM", tip: "Peak cognitive output window" };
    if (hour >= 12 && hour < 18)
      return { label: "Afternoon Deep Work", icon: "☀️", time: "12:00 PM - 6:00 PM", tip: "Execution & deep problem solving" };
    return { label: "Evening Review & Wind Down", icon: "🌙", time: "6:00 PM - 12:00 AM", tip: "Consolidation & planning tomorrow" };
  }, []);

  // Projected ETAs ("Future You")
  const projectETAs = useMemo(() => {
    return projectTrees.map((proj) => {
      const total = proj.totalChildrenCount || 1;
      const completed = proj.completedChildrenCount || 0;
      const remaining = total - completed;

      const weeksNeeded = Math.max(1, Math.ceil(remaining / 2));
      const estDate = new Date();
      estDate.setDate(estDate.getDate() + weeksNeeded * 7);

      return {
        title: proj.title,
        remaining,
        estDate: estDate.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      };
    });
  }, [projectTrees]);

  const handleToggleTask = async (e: React.MouseEvent, task: TaskRecord) => {
    soundManager.playClick();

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

  const handleDownloadBackup = () => {
    soundManager.playClick();
    window.location.href = "/api/export";
  };

  return (
    <div>
      {/* Floating XP Effects */}
      {floatingXPs.map((xp) => (
        <div key={xp.id} className="floating-xp" style={{ left: xp.x, top: xp.y }}>
          {xp.text}
        </div>
      ))}

      {/* Header Bar */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <h2 style={{ fontSize: "1.75rem", fontWeight: 800, letterSpacing: "-0.03em" }}>
              Personal Command Dashboard
            </h2>
          </div>
          <p style={{ color: "var(--text-secondary)", marginTop: "0.2rem", fontSize: "0.9rem" }}>
            Mission matrix, energy focus block, project progress ETAs, and daily system analytics
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <button
            onClick={handleDownloadBackup}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              backgroundColor: "var(--bg-card)",
              border: "1px solid var(--border-color)",
              color: "var(--text-primary)",
              padding: "0.65rem 1.1rem",
              borderRadius: "10px",
              fontWeight: 600,
              fontSize: "0.85rem",
            }}
          >
            <Download size={16} />
            <span>Export JSON</span>
          </button>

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
            }}
          >
            <Plus size={18} />
            <span>New Mission</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ color: "var(--text-muted)", padding: "2rem 0" }}>Loading dashboard command...</div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(12, 1fr)", gap: "1.5rem" }}>
          {/* Top KPI Metrics Bar (12 cols) */}
          <div
            style={{
              gridColumn: "span 12",
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: "1rem",
            }}
          >
            {/* Metric 1 */}
            <div
              style={{
                backgroundColor: "var(--bg-card)",
                borderRadius: "14px",
                padding: "1.25rem",
                border: "1px solid var(--border-subtle)",
                display: "flex",
                alignItems: "center",
                gap: "1rem",
              }}
            >
              <div
                style={{
                  padding: "0.75rem",
                  backgroundColor: "rgba(99, 102, 241, 0.12)",
                  borderRadius: "12px",
                  color: "var(--accent-primary)",
                }}
              >
                <Layers size={22} />
              </div>
              <div>
                <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 700, letterSpacing: "0.08em" }}>
                  TOTAL MISSIONS
                </div>
                <div style={{ fontSize: "1.5rem", fontWeight: 800, marginTop: "0.1rem" }}>{tasksList.length}</div>
              </div>
            </div>

            {/* Metric 2 */}
            <div
              style={{
                backgroundColor: "var(--bg-card)",
                borderRadius: "14px",
                padding: "1.25rem",
                border: "1px solid var(--border-subtle)",
                display: "flex",
                alignItems: "center",
                gap: "1rem",
              }}
            >
              <div
                style={{
                  padding: "0.75rem",
                  backgroundColor: "rgba(74, 225, 118, 0.12)",
                  borderRadius: "12px",
                  color: "var(--accent-green)",
                }}
              >
                <CheckCircle2 size={22} />
              </div>
              <div>
                <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 700, letterSpacing: "0.08em" }}>
                  COMPLETED TODAY
                </div>
                <div style={{ fontSize: "1.5rem", fontWeight: 800, marginTop: "0.1rem" }}>{completedTasks.length}</div>
              </div>
            </div>

            {/* Metric 3 */}
            <div
              style={{
                backgroundColor: "var(--bg-card)",
                borderRadius: "14px",
                padding: "1.25rem",
                border: "1px solid var(--border-subtle)",
                display: "flex",
                alignItems: "center",
                gap: "1rem",
              }}
            >
              <div
                style={{
                  padding: "0.75rem",
                  backgroundColor: "rgba(56, 189, 248, 0.12)",
                  borderRadius: "12px",
                  color: "var(--accent-blue)",
                }}
              >
                <Zap size={22} />
              </div>
              <div>
                <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 700, letterSpacing: "0.08em" }}>
                  DAILY CAPACITY
                </div>
                <div style={{ fontSize: "1.5rem", fontWeight: 800, marginTop: "0.1rem" }}>{completionPercentage}%</div>
              </div>
            </div>

            {/* Metric 4 */}
            <div
              style={{
                backgroundColor: "var(--bg-card)",
                borderRadius: "14px",
                padding: "1.25rem",
                border: "1px solid var(--border-subtle)",
                display: "flex",
                alignItems: "center",
                gap: "1rem",
              }}
            >
              <div
                style={{
                  padding: "0.75rem",
                  backgroundColor: "rgba(255, 179, 173, 0.15)",
                  borderRadius: "12px",
                  color: "var(--accent-red)",
                }}
              >
                <Flame size={22} />
              </div>
              <div>
                <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 700, letterSpacing: "0.08em" }}>
                  FORGE STREAK
                </div>
                <div style={{ fontSize: "1.5rem", fontWeight: 800, marginTop: "0.1rem" }}>
                  {scoreData?.bestStreak || 0} Days
                </div>
              </div>
            </div>
          </div>

          {/* Left Main Area: Focus Block & Mission Tree (8 cols) */}
          <div style={{ gridColumn: "span 8", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            {/* Focus Block Banner */}
            <div
              style={{
                backgroundColor: "var(--bg-card)",
                borderRadius: "16px",
                padding: "1.5rem",
                border: "1px solid var(--border-color)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                background: "linear-gradient(135deg, var(--bg-card) 0%, rgba(30, 41, 59, 0.5) 100%)",
              }}
            >
              <div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 700, letterSpacing: "0.1em" }}>
                  CURRENT FOCUS BLOCK
                </div>
                <h3 style={{ fontSize: "1.4rem", fontWeight: 800, marginTop: "0.25rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <span>{timeOfDayState.icon}</span> {timeOfDayState.label}
                </h3>
                <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginTop: "0.25rem" }}>
                  {timeOfDayState.time} — <span style={{ color: "var(--accent-primary)", fontWeight: 600 }}>{timeOfDayState.tip}</span>
                </p>
              </div>

              <div
                style={{
                  backgroundColor: "rgba(99, 102, 241, 0.12)",
                  border: "1px solid var(--accent-primary)",
                  padding: "0.85rem 1.25rem",
                  borderRadius: "12px",
                  textAlign: "center",
                }}
              >
                <Clock size={24} style={{ color: "var(--accent-primary)", margin: "0 auto 0.2rem auto" }} />
                <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)", fontWeight: 600 }}>Optimal Energy</div>
              </div>
            </div>

            {/* Mission Sectors */}
            {CATEGORIES.slice(0, 2).map((cat) => {
              const Icon = cat.icon;
              const catTasks = activeTasks.filter(
                (t) => (t.lifeArea || "coding").toLowerCase() === cat.id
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
                    }}
                  />

                  {/* Sector Title */}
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
                        No active missions in this sector.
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

          {/* Right Column: Project Progress, ETAs, & System Story Log (4 cols) */}
          <div style={{ gridColumn: "span 4", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            {/* Active Project Progress Tree */}
            <div
              style={{
                backgroundColor: "var(--bg-card)",
                borderRadius: "16px",
                padding: "1.5rem",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <h3 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                <Award size={18} style={{ color: "var(--accent-primary)" }} /> Active Project Progress
              </h3>

              {projectTrees.length === 0 ? (
                <div style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
                  No active projects with subtask trees.
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                  {projectTrees.map((proj) => (
                    <div key={proj.id}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", marginBottom: "0.35rem" }}>
                        <span style={{ fontWeight: 600 }}>{proj.title}</span>
                        <span style={{ color: "var(--text-secondary)" }}>
                          {proj.progressPercentage}% ({proj.completedChildrenCount}/{proj.totalChildrenCount})
                        </span>
                      </div>
                      <div style={{ width: "100%", height: "8px", backgroundColor: "var(--bg-primary)", borderRadius: "4px", overflow: "hidden" }}>
                        <div
                          style={{
                            width: `${proj.progressPercentage}%`,
                            height: "100%",
                            backgroundColor:
                              proj.progressPercentage === 100 ? "var(--accent-green)" : "var(--accent-primary)",
                            transition: "width 0.4s ease",
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Future You - Projected ETAs */}
            <div
              style={{
                backgroundColor: "var(--bg-card)",
                borderRadius: "16px",
                padding: "1.5rem",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <h3 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                <TrendingUp size={18} style={{ color: "var(--accent-green)" }} /> Future You — ETAs
              </h3>

              {projectETAs.length === 0 ? (
                <div style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
                  No active project ETAs calculated.
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  {projectETAs.map((eta, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: "0.75rem",
                        borderRadius: "10px",
                        backgroundColor: "var(--bg-card-high)",
                        border: "1px solid var(--border-subtle)",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: "0.85rem" }}>{eta.title}</div>
                        <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                          {eta.remaining} subtasks remaining
                        </div>
                      </div>
                      <div style={{ fontWeight: 700, color: "var(--accent-green)", fontSize: "0.82rem" }}>
                        Est. {eta.estDate}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Today's AI System Story */}
            <div
              style={{
                backgroundColor: "var(--bg-card)",
                borderRadius: "16px",
                padding: "1.5rem",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <h3 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: "0.75rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                <Sparkles size={18} style={{ color: "#f59e0b" }} /> Today's System Story
              </h3>
              <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", lineHeight: 1.5 }}>
                {story || "Log habit completions and tasks to generate today's performance narrative."}
              </p>
            </div>

            {/* Completed Feed */}
            <section style={{ backgroundColor: "var(--bg-card)", borderRadius: "16px", padding: "1.25rem", border: "1px solid var(--border-subtle)" }}>
              <h4 style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--text-muted)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.85rem", display: "flex", alignItems: "center", gap: "0.35rem" }}>
                <CheckCircle2 size={14} style={{ color: "var(--accent-green)" }} /> Completed Today ({completedTasks.length})
              </h4>

              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", maxHeight: "180px", overflowY: "auto" }}>
                {completedTasks.length === 0 ? (
                  <div style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>No completions yet today.</div>
                ) : (
                  completedTasks.map((t) => (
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
                  ))
                )}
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
