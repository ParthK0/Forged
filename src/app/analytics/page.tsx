"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState, useMemo } from "react";
import {
  BarChart3,
  Flame,
  Award,
  BookOpen,
  Dumbbell,
  Terminal,
  Briefcase,
  TrendingUp,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

export default function AnalyticsPage() {
  const [tasksList, setTasksList] = useState<any[]>([]);
  const [completionsList, setCompletionsList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/tasks").then((r) => r.json()),
      fetch("/api/completions").then((r) => r.json()),
    ])
      .then(([tasksData, completionsData]) => {
        if (Array.isArray(tasksData)) setTasksList(tasksData);
        if (Array.isArray(completionsData)) setCompletionsList(completionsData);
      })
      .finally(() => setLoading(false));
  }, []);

  // Life Area Stats & Progress Rings
  const categoryStats = useMemo(() => {
    const categories = [
      { id: "study", name: "Study", icon: BookOpen, color: "#4d8eff" },
      { id: "gym", name: "Gym", icon: Dumbbell, color: "#ffb3ad" },
      { id: "coding", name: "Coding", icon: Terminal, color: "#4ae176" },
      { id: "career", name: "Career", icon: Briefcase, color: "#8b5cf6" },
    ];

    return categories.map((cat) => {
      const catTasks = tasksList.filter((t) => (t.lifeArea || "").toLowerCase() === cat.id);
      const done = catTasks.filter((t) => t.completed).length;
      const total = catTasks.length || 1;
      const percent = Math.round((done / total) * 100);

      return {
        ...cat,
        doneCount: done,
        totalCount: total,
        percent,
      };
    });
  }, [tasksList]);

  // Active Streaks Leaderboard
  const activeHabitStreaks = useMemo(() => {
    return tasksList
      .filter((t) => t.type === "habit" || t.streakCount > 0)
      .sort((a, b) => (b.streakCount || 0) - (a.streakCount || 0));
  }, [tasksList]);

  // Dummy 14-day trend line
  const scoreTrendData = useMemo(() => {
    const data = [];
    const now = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      data.push({
        date: label,
        score: 400 + (13 - i) * 35 + Math.floor(Math.random() * 40),
      });
    }
    return data;
  }, []);

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: "2rem" }}>
        <h2 style={{ fontSize: "1.85rem", fontWeight: 900, letterSpacing: "-0.03em" }}>
          Performance Analytics
        </h2>
        <p style={{ color: "var(--text-secondary)", marginTop: "0.2rem", fontSize: "0.95rem" }}>
          Quantitative discipline matrix and habit streak momentum
        </p>
      </div>

      {loading ? (
        <div style={{ color: "var(--text-muted)" }}>Loading performance metrics...</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
          {/* Bento Grid 4 Stat Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "1.5rem" }}>
            {categoryStats.map((cat) => {
              const Icon = cat.icon;
              return (
                <div
                  key={cat.id}
                  style={{
                    backgroundColor: "var(--bg-card)",
                    borderRadius: "16px",
                    padding: "1.5rem",
                    border: "1px solid var(--border-subtle)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    position: "relative",
                    overflow: "hidden",
                  }}
                >
                  <div>
                    <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--text-muted)", letterSpacing: "0.1em", textTransform: "uppercase" }}>
                      {cat.name}
                    </div>
                    <div style={{ fontSize: "2.1rem", fontWeight: 900, color: cat.color, marginTop: "0.25rem", lineHeight: 1 }}>
                      {cat.doneCount}
                    </div>
                    <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: "0.35rem" }}>
                      {cat.percent}% complete
                    </div>
                  </div>

                  {/* SVG Circular Progress Ring */}
                  <div style={{ position: "relative", width: "64px", height: "64px" }}>
                    <svg width="64" height="64" viewBox="0 0 36 36" style={{ transform: "rotate(-90deg)" }}>
                      <circle cx="18" cy="18" r="16" fill="none" stroke="var(--bg-card-highest)" strokeWidth="3.5" />
                      <circle
                        cx="18"
                        cy="18"
                        r="16"
                        fill="none"
                        stroke={cat.color}
                        strokeWidth="3.5"
                        strokeDasharray="100"
                        strokeDashoffset={100 - cat.percent}
                        strokeLinecap="round"
                        style={{ transition: "stroke-dashoffset 0.8s ease" }}
                      />
                    </svg>
                    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: cat.color }}>
                      <Icon size={20} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Main Analytics Layout: Chart Left (Col 8), Leaderboard Right (Col 4) */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(12, 1fr)", gap: "1.5rem" }}>
            {/* Chart Area (8 cols) */}
            <div
              style={{
                gridColumn: "span 8",
                backgroundColor: "var(--bg-card)",
                borderRadius: "16px",
                padding: "1.5rem",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
                <h3 style={{ fontSize: "1.15rem", fontWeight: 800 }}>Productivity Score (14 Days)</h3>
                <span style={{ fontSize: "0.8rem", color: "var(--accent-primary)", fontWeight: 700 }}>
                  +28% Trajectory
                </span>
              </div>

              <div style={{ height: 260, width: "100%" }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={scoreTrendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#272a31" />
                    <XAxis dataKey="date" stroke="#8c909f" fontSize={11} />
                    <YAxis stroke="#8c909f" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#191b23",
                        borderColor: "#424754",
                        borderRadius: "8px",
                        color: "#e1e2ec",
                        fontSize: "12px",
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="score"
                      stroke="#4d8eff"
                      strokeWidth={3}
                      dot={{ fill: "#10131a", stroke: "#4d8eff", strokeWidth: 2, r: 5 }}
                      activeDot={{ r: 7 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Active Streaks Leaderboard (4 cols) */}
            <div
              style={{
                gridColumn: "span 4",
                backgroundColor: "var(--bg-card)",
                borderRadius: "16px",
                padding: "1.5rem",
                border: "1px solid var(--border-subtle)",
                display: "flex",
                flexDirection: "column",
              }}
            >
              <h3 style={{ fontSize: "1.1rem", fontWeight: 800, marginBottom: "1.25rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                <Flame size={20} style={{ color: "var(--accent-red)" }} /> Active Streaks
              </h3>

              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", flex: 1, overflowY: "auto" }}>
                {activeHabitStreaks.length === 0 ? (
                  <div style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
                    No active streak habits found. Complete habits daily to build streaks!
                  </div>
                ) : (
                  activeHabitStreaks.map((item, idx) => (
                    <div
                      key={item.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "0.85rem 1rem",
                        backgroundColor: idx === 0 ? "rgba(164, 2, 23, 0.15)" : "var(--bg-card-high)",
                        border: idx === 0 ? "1px solid rgba(255, 179, 173, 0.4)" : "1px solid var(--border-subtle)",
                        borderRadius: "12px",
                        boxShadow: idx === 0 ? "0 0 15px rgba(255, 179, 173, 0.15)" : "none",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                        <div
                          style={{
                            width: "28px",
                            height: "28px",
                            borderRadius: "50%",
                            backgroundColor: idx === 0 ? "var(--accent-red)" : "var(--bg-card-highest)",
                            color: idx === 0 ? "#410004" : "var(--text-primary)",
                            fontWeight: 800,
                            fontSize: "0.8rem",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          {idx + 1}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: "0.9rem" }}>{item.title}</div>
                          <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
                            {item.lifeArea || "habit"}
                          </div>
                        </div>
                      </div>

                      <div
                        style={{
                          backgroundColor: idx === 0 ? "var(--accent-red)" : "rgba(77, 142, 255, 0.15)",
                          color: idx === 0 ? "#410004" : "var(--accent-blue)",
                          padding: "0.25rem 0.65rem",
                          borderRadius: "9999px",
                          fontWeight: 800,
                          fontSize: "0.78rem",
                        }}
                      >
                        {item.streakCount} Days
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
