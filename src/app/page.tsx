"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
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
  Activity,
  Timer,
  Calendar,
  BarChart3,
  Infinity as InfinityIcon,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { soundManager } from "@/lib/sounds";
import { TaskRecord, buildTaskTree } from "@/lib/task-tree";
import { formatMinutes } from "@/lib/timeline";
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

  // Continuous Timeline State (from 1 Aug to present/future)
  const [timelineData, setTimelineData] = useState<{
    timeline: any[];
    summary: any;
    startDate: string;
    endDate: string;
  } | null>(null);
  const [timelineRange, setTimelineRange] = useState<"all" | "30d" | "14d" | "7d">("all");
  const [timelineLoading, setTimelineLoading] = useState(true);

  // Fetch Continuous Timeline data starting from August 1st
  const fetchTimeline = useCallback(async () => {
    try {
      setTimelineLoading(true);
      const res = await fetch("/api/analytics/timeline?startDate=2026-08-01");
      const data = await res.json();
      if (data.timeline) {
        setTimelineData(data);
      }
    } catch (err) {
      console.error("Timeline fetch error:", err);
    } finally {
      setTimelineLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTimeline();
  }, [fetchTimeline]);

  // Displayed timeline subset based on range filter
  const displayedTimeline = useMemo(() => {
    if (!timelineData?.timeline) return [];
    if (timelineRange === "all") return timelineData.timeline;
    const count = timelineRange === "30d" ? 30 : timelineRange === "14d" ? 14 : 7;
    return timelineData.timeline.slice(-count);
  }, [timelineData, timelineRange]);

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

          {/* Continuous Habit Time Investment Timeline (1 Aug → Present & Future) (12 cols) */}
          <div
            style={{
              gridColumn: "span 12",
              backgroundColor: "var(--bg-card)",
              borderRadius: "16px",
              padding: "1.5rem",
              border: "1px solid var(--border-subtle)",
              position: "relative",
              overflow: "hidden",
            }}
          >
            {/* Header with Title, Range Presets, and Continuous Badge */}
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
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <TrendingUp size={20} style={{ color: "var(--accent-blue)" }} />
                  <h3 style={{ fontSize: "1.2rem", fontWeight: 800, letterSpacing: "-0.02em" }}>
                    Continuous Habit Time Investment
                  </h3>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.35rem",
                      backgroundColor: "rgba(77, 142, 255, 0.12)",
                      border: "1px solid rgba(77, 142, 255, 0.3)",
                      color: "var(--accent-blue)",
                      padding: "0.2rem 0.55rem",
                      borderRadius: "6px",
                      fontSize: "0.72rem",
                      fontWeight: 800,
                    }}
                  >
                    <InfinityIcon size={12} />
                    <span>From 1 Aug → Present & Future</span>
                  </div>
                </div>
                <p style={{ color: "var(--text-secondary)", fontSize: "0.82rem", marginTop: "0.25rem" }}>
                  Seamless daily time tracking across all monthly habits without monthly cutoff constraints
                </p>
              </div>

              {/* Range Filter Buttons */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  backgroundColor: "var(--bg-card-high)",
                  padding: "0.25rem",
                  borderRadius: "10px",
                  border: "1px solid var(--border-subtle)",
                  gap: "0.25rem",
                }}
              >
                {(
                  [
                    { id: "all", label: "Complete (1 Aug+)" },
                    { id: "30d", label: "30 Days" },
                    { id: "14d", label: "14 Days" },
                    { id: "7d", label: "7 Days" },
                  ] as const
                ).map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => {
                      soundManager.playClick();
                      setTimelineRange(preset.id);
                    }}
                    style={{
                      padding: "0.35rem 0.75rem",
                      borderRadius: "7px",
                      fontSize: "0.75rem",
                      fontWeight: 800,
                      backgroundColor: timelineRange === preset.id ? "var(--accent-blue)" : "transparent",
                      color: timelineRange === preset.id ? "#00285d" : "var(--text-secondary)",
                      border: "none",
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                    }}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Bento Summary Stat Chips */}
            {timelineData?.summary && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(4, 1fr)",
                  gap: "0.85rem",
                  marginBottom: "1.25rem",
                }}
              >
                {/* Total Time Logged */}
                <div
                  style={{
                    backgroundColor: "var(--bg-card-high)",
                    borderRadius: "12px",
                    padding: "0.85rem 1rem",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "var(--text-muted)", fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase" }}>
                    <Clock size={13} style={{ color: "var(--accent-blue)" }} /> Total Time (1 Aug+)
                  </div>
                  <div style={{ fontSize: "1.3rem", fontWeight: 900, color: "var(--accent-blue)", marginTop: "0.2rem" }}>
                    {timelineData.summary.totalHours} hrs
                  </div>
                  <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
                    {timelineData.summary.totalMinutes.toLocaleString()} minutes logged
                  </div>
                </div>

                {/* Daily Average */}
                <div
                  style={{
                    backgroundColor: "var(--bg-card-high)",
                    borderRadius: "12px",
                    padding: "0.85rem 1rem",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "var(--text-muted)", fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase" }}>
                    <Timer size={13} style={{ color: "var(--accent-green)" }} /> Daily Avg Focus
                  </div>
                  <div style={{ fontSize: "1.3rem", fontWeight: 900, color: "var(--accent-green)", marginTop: "0.2rem" }}>
                    {formatMinutes(timelineData.summary.averageDailyMinutes)}/day
                  </div>
                  <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
                    Across {timelineData.summary.totalDays} tracked days
                  </div>
                </div>

                {/* Peak Focus Day */}
                <div
                  style={{
                    backgroundColor: "var(--bg-card-high)",
                    borderRadius: "12px",
                    padding: "0.85rem 1rem",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "var(--text-muted)", fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase" }}>
                    <Award size={13} style={{ color: "var(--accent-purple)" }} /> Peak Day Record
                  </div>
                  <div style={{ fontSize: "1.3rem", fontWeight: 900, color: "var(--accent-purple)", marginTop: "0.2rem" }}>
                    {timelineData.summary.peakDay ? `${timelineData.summary.peakDay.minutes}m` : "--"}
                  </div>
                  <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
                    {timelineData.summary.peakDay ? timelineData.summary.peakDay.displayDate : "No entries yet"}
                  </div>
                </div>

                {/* Consistency & Active Days */}
                <div
                  style={{
                    backgroundColor: "var(--bg-card-high)",
                    borderRadius: "12px",
                    padding: "0.85rem 1rem",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "var(--text-muted)", fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase" }}>
                    <CheckCircle2 size={13} style={{ color: "var(--accent-red)" }} /> Consistency
                  </div>
                  <div style={{ fontSize: "1.3rem", fontWeight: 900, color: "var(--accent-red)", marginTop: "0.2rem" }}>
                    {timelineData.summary.activeDaysCount} / {timelineData.summary.totalDays} Days
                  </div>
                  <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
                    {timelineData.summary.totalDays > 0
                      ? `${Math.round((timelineData.summary.activeDaysCount / timelineData.summary.totalDays) * 100)}% active habit consistency`
                      : "0%"}
                  </div>
                </div>
              </div>
            )}

            {/* Continuous Line Graph (Area Chart with Recharts) */}
            {timelineLoading ? (
              <div style={{ height: "220px", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)", fontSize: "0.85rem" }}>
                Loading continuous timeline from 1 Aug...
              </div>
            ) : displayedTimeline.length === 0 ? (
              <div style={{ height: "220px", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)", fontSize: "0.85rem" }}>
                No habit time entries recorded yet. Start logging time in the Monthly Habit Tracker!
              </div>
            ) : (
              <div style={{ height: "230px", width: "100%" }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={displayedTimeline}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="dashboardTimelineGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--accent-blue)" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="var(--accent-blue)" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#272a31" vertical={false} />
                    <XAxis
                      dataKey="displayDate"
                      stroke="#8c909f"
                      fontSize={11}
                      tickLine={false}
                      minTickGap={20}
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
                                minWidth: "210px",
                              }}
                            >
                              <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", marginBottom: "0.25rem" }}>
                                {item.displayDate} ({item.date})
                              </div>
                              <div style={{ fontSize: "1.25rem", fontWeight: 900, color: "var(--accent-blue)", marginBottom: "0.4rem" }}>
                                {item.totalMinutes > 0 ? `${item.totalMinutes} mins (${item.hours} hrs)` : "0 mins logged"}
                              </div>
                              {item.breakdown && item.breakdown.length > 0 && (
                                <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem", borderTop: "1px solid #2e3340", paddingTop: "0.4rem" }}>
                                  {item.breakdown.map((h: any, idx: number) => (
                                    <div key={idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.72rem", gap: "0.5rem" }}>
                                      <span style={{ display: "flex", alignItems: "center", gap: "0.35rem", color: "var(--text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                        <span style={{ width: "6px", height: "6px", borderRadius: "50%", backgroundColor: h.color || "#4d8eff", flexShrink: 0 }} />
                                        {h.title}
                                      </span>
                                      <span style={{ fontWeight: 800, color: h.color || "#4d8eff" }}>{h.minutes}m</span>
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
                      dataKey="totalMinutes"
                      stroke="var(--accent-blue)"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#dashboardTimelineGradient)"
                      dot={(props: any) => {
                        const { cx, cy, payload } = props;
                        if (!cx || !cy) return null;
                        if (payload.totalMinutes > 0) {
                          return (
                            <circle
                              key={`dot-${payload.date}`}
                              cx={cx}
                              cy={cy}
                              r={3.5}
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

            {/* Life Area Category Breakdown footer pills */}
            {timelineData?.summary?.byLifeArea && Object.keys(timelineData.summary.byLifeArea).length > 0 && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "0.75rem",
                  marginTop: "1rem",
                  paddingTop: "0.85rem",
                  borderTop: "1px solid var(--border-subtle)",
                }}
              >
                <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  Time Investment by Area:
                </span>
                {Object.entries(timelineData.summary.byLifeArea).map(([area, stats]: [string, any]) => {
                  const categoryMeta = CATEGORIES.find((c) => c.id === area);
                  const color = categoryMeta?.color || "#4d8eff";
                  return (
                    <div
                      key={area}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.4rem",
                        backgroundColor: "var(--bg-card-high)",
                        border: "1px solid var(--border-subtle)",
                        padding: "0.25rem 0.65rem",
                        borderRadius: "8px",
                        fontSize: "0.75rem",
                      }}
                    >
                      <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: color }} />
                      <span style={{ fontWeight: 700, textTransform: "capitalize" }}>{area}:</span>
                      <span style={{ fontWeight: 800, color }}>{stats.hours}h ({stats.percentage}%)</span>
                    </div>
                  );
                })}
              </div>
            )}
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
