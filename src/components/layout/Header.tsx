"use client";

import { useEffect, useState } from "react";
import { Flame, Trophy } from "lucide-react";
import { soundManager } from "@/lib/sounds";

interface ScoreResponse {
  score: number;
  bestStreak: number;
  badge?: {
    label: string;
    color: string;
    bgColor: string;
    icon: string;
  };
}

export default function Header() {
  const [scoreData, setScoreData] = useState<ScoreResponse>({
    score: 0,
    bestStreak: 0,
  });

  const fetchScore = () => {
    fetch("/api/score")
      .then((res) => res.json())
      .then((data) => {
        if (data && typeof data.score === "number") {
          if (data.score > scoreData.score && scoreData.score > 0) {
            soundManager.playScoreTick();
          }
          setScoreData(data);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    fetchScore();
    const interval = setInterval(fetchScore, 8000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="header">
      <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
        <div>
          <div
            style={{
              fontSize: "0.7rem",
              fontWeight: 700,
              color: "var(--accent-primary)",
              letterSpacing: "0.15em",
              textTransform: "uppercase",
            }}
          >
            {new Date().toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}
          </div>
          <h1 style={{ fontSize: "1.25rem", fontWeight: 800, letterSpacing: "-0.02em" }}>
            Dominate the Day.
          </h1>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
        {/* Computed Streak Badge */}
        {scoreData.badge && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.35rem",
              backgroundColor: scoreData.badge.bgColor,
              color: scoreData.badge.color,
              padding: "0.4rem 0.85rem",
              borderRadius: "9999px",
              fontSize: "0.8rem",
              fontWeight: 700,
              border: `1px solid ${scoreData.badge.color}40`,
            }}
          >
            <span>{scoreData.badge.icon}</span>
            <span>{scoreData.badge.label}</span>
          </div>
        )}

        {/* Score & Streak Block (Stitch Design) */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "1.25rem",
            backgroundColor: "var(--bg-card-high)",
            border: "1px solid var(--border-color)",
            padding: "0.5rem 1.25rem",
            borderRadius: "14px",
            boxShadow: "0 4px 20px rgba(0, 0, 0, 0.4)",
          }}
        >
          {/* XP Score */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
            <span
              style={{
                fontSize: "0.65rem",
                fontWeight: 700,
                color: "var(--text-muted)",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
              }}
            >
              FORGE SCORE
            </span>
            <div style={{ display: "flex", alignItems: "baseline", gap: "0.25rem", color: "var(--accent-primary)" }}>
              <span style={{ fontSize: "1.35rem", fontWeight: 900, lineHeight: 1 }}>{scoreData.score}</span>
              <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--accent-primary)", opacity: 0.7 }}>
                xp
              </span>
            </div>
          </div>

          <div style={{ width: "1px", height: "28px", backgroundColor: "var(--border-color)" }} />

          {/* Streak Pill */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <span
              style={{
                fontSize: "0.65rem",
                fontWeight: 700,
                color: "var(--text-muted)",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                marginBottom: "2px",
              }}
            >
              STREAK
            </span>
            <div
              style={{
                backgroundColor: "rgba(164, 2, 23, 0.25)",
                border: "1px solid rgba(255, 179, 173, 0.4)",
                color: "var(--accent-red)",
                fontWeight: 800,
                padding: "0.15rem 0.6rem",
                borderRadius: "9999px",
                fontSize: "0.78rem",
                display: "flex",
                alignItems: "center",
                gap: "0.25rem",
                boxShadow: "0 0 12px rgba(164, 2, 23, 0.3)",
              }}
            >
              <span>🔥</span>
              <span>{scoreData.bestStreak}</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
