"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState, useMemo } from "react";
import {
  LayoutDashboard,
  Trophy,
  Flame,
  Clock,
  Sparkles,
  Award,
  TrendingUp,
  Download,
} from "lucide-react";
import { soundManager } from "@/lib/sounds";
import { TaskRecord, buildTaskTree } from "@/lib/task-tree";
import { computeGlobalScore } from "@/lib/score";

export default function DashboardPage() {
  const [tasksList, setTasksList] = useState<TaskRecord[]>([]);
  const [completionsList, setCompletionsList] = useState<any[]>([]);
  const [story, setStory] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/tasks").then((r) => r.json()),
      fetch("/api/score").then((r) => r.json()),
      fetch("/api/story").then((r) => r.json()),
    ])
      .then(([tasksData, scoreData, storyData]) => {
        if (Array.isArray(tasksData)) setTasksList(tasksData);
        if (storyData?.story) setStory(storyData.story);
      })
      .finally(() => setLoading(false));
  }, []);

  const projectTrees = useMemo(() => {
    const tree = buildTaskTree(tasksList);
    return tree.filter((node) => node.children.length > 0);
  }, [tasksList]);

  // Timeline of day indicator
  const timeOfDayState = useMemo(() => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return { label: "Morning Prime Focus", icon: "🌅", time: "5:00 AM - 12:00 PM" };
    if (hour >= 12 && hour < 18) return { label: "Afternoon Deep Work", icon: "☀️", time: "12:00 PM - 6:00 PM" };
    return { label: "Evening Review & Wind Down", icon: "🌙", time: "6:00 PM - 12:00 AM" };
  }, []);

  // Future You ETA projections
  const projectETAs = useMemo(() => {
    return projectTrees.map((proj) => {
      const total = proj.totalChildrenCount || 1;
      const completed = proj.completedChildrenCount || 0;
      const remaining = total - completed;

      // Dummy rate: 2 subtasks per week
      const weeksNeeded = Math.ceil(remaining / 2);
      const estDate = new Date();
      estDate.setDate(estDate.getDate() + weeksNeeded * 7);

      return {
        title: proj.title,
        remaining,
        estDate: estDate.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      };
    });
  }, [projectTrees]);

  const handleDownloadBackup = () => {
    soundManager.playClick();
    window.location.href = "/api/export";
  };

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
        <div>
          <h2 style={{ fontSize: "1.75rem", fontWeight: 700 }}>Personal Command Dashboard</h2>
          <p style={{ color: "var(--text-secondary)", marginTop: "0.25rem" }}>
            Live widgets, project ETAs, timeline focus, and system story summary
          </p>
        </div>

        <button
          onClick={handleDownloadBackup}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            backgroundColor: "var(--bg-card)",
            border: "1px solid var(--border-color)",
            color: "var(--text-primary)",
            padding: "0.6rem 1rem",
            borderRadius: "8px",
            fontWeight: 600,
            fontSize: "0.85rem",
          }}
        >
          <Download size={16} />
          <span>Export JSON Backup</span>
        </button>
      </div>

      {loading ? (
        <div style={{ color: "var(--text-muted)" }}>Loading widgets...</div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(12, 1fr)", gap: "1.5rem" }}>
          {/* Widget 1: Timeline of Day Focus (Col 8) */}
          <div
            style={{
              gridColumn: "span 8",
              backgroundColor: "var(--bg-card)",
              borderRadius: "12px",
              padding: "1.5rem",
              border: "1px solid var(--border-color)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)", fontWeight: 500 }}>
                CURRENT FOCUS BLOCK
              </div>
              <h3 style={{ fontSize: "1.35rem", fontWeight: 700, marginTop: "0.25rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span>{timeOfDayState.icon}</span> {timeOfDayState.label}
              </h3>
              <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>
                Window: {timeOfDayState.time}
              </p>
            </div>

            <div
              style={{
                backgroundColor: "rgba(99, 102, 241, 0.1)",
                border: "1px solid var(--accent-primary)",
                padding: "0.75rem 1.25rem",
                borderRadius: "8px",
                textAlign: "right",
              }}
            >
              <Clock size={24} style={{ color: "var(--accent-primary)", marginBottom: "0.25rem" }} />
              <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>Optimal Energy State</div>
            </div>
          </div>

          {/* Widget 2: Today's Story Log (Col 4) */}
          <div
            style={{
              gridColumn: "span 4",
              backgroundColor: "var(--bg-card)",
              borderRadius: "12px",
              padding: "1.5rem",
              border: "1px solid var(--border-color)",
            }}
          >
            <h3 style={{ fontSize: "1.05rem", fontWeight: 600, marginBottom: "0.75rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <Sparkles size={18} style={{ color: "#f59e0b" }} /> Today's Story
            </h3>
            <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", lineHeight: 1.5 }}>
              {story}
            </p>
          </div>

          {/* Widget 3: Project Progress Bars (Col 6) */}
          <div
            style={{
              gridColumn: "span 6",
              backgroundColor: "var(--bg-card)",
              borderRadius: "12px",
              padding: "1.5rem",
              border: "1px solid var(--border-color)",
            }}
          >
            <h3 style={{ fontSize: "1.05rem", fontWeight: 600, marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <Award size={18} /> Active Project Tree Progress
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
                            proj.progressPercentage === 100 ? "var(--accent-success)" : "var(--accent-primary)",
                          transition: "width 0.4s ease",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Widget 4: Future You Projections (Col 6) */}
          <div
            style={{
              gridColumn: "span 6",
              backgroundColor: "var(--bg-card)",
              borderRadius: "12px",
              padding: "1.5rem",
              border: "1px solid var(--border-color)",
            }}
          >
            <h3 style={{ fontSize: "1.05rem", fontWeight: 600, marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <TrendingUp size={18} style={{ color: "#10b981" }} /> Future You — Projected ETAs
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
                      borderRadius: "8px",
                      backgroundColor: "var(--bg-primary)",
                      border: "1px solid var(--border-color)",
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
                    <div style={{ fontWeight: 700, color: "var(--accent-success)", fontSize: "0.85rem" }}>
                      Est. {eta.estDate}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
