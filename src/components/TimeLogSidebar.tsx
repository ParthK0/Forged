"use client";

import { useState } from "react";
import { Clock, X, CheckCircle2, SkipForward, Timer } from "lucide-react";
import { soundManager } from "@/lib/sounds";

const MONTH_NAMES_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const QUICK_TIMES = [
  { label: "0 min", minutes: 0 },
  { label: "15 min", minutes: 15 },
  { label: "30 min", minutes: 30 },
  { label: "45 min", minutes: 45 },
  { label: "1 hr", minutes: 60 },
  { label: "1.5 hr", minutes: 90 },
  { label: "2 hr", minutes: 120 },
];

interface TimeLogSidebarProps {
  isOpen: boolean;
  taskTitle: string;
  taskColor: string;
  lifeArea: string;
  dateStr: string; // YYYY-MM-DD
  estimatedMinutes?: number;
  existingMinutes?: number;
  onLogTime: (minutes: number) => Promise<void>;
  onSkip: () => Promise<void>;
  onClose: () => void;
}

export default function TimeLogSidebar({
  isOpen,
  taskTitle,
  taskColor,
  lifeArea,
  dateStr,
  estimatedMinutes,
  existingMinutes,
  onLogTime,
  onSkip,
  onClose,
}: TimeLogSidebarProps) {
  const initialMins = existingMinutes !== undefined ? existingMinutes : (estimatedMinutes || 0);
  const [hours, setHours] = useState(Math.floor(initialMins / 60));
  const [minutes, setMinutes] = useState(initialMins % 60);
  const [saving, setSaving] = useState(false);

  const totalMinutes = hours * 60 + minutes;

  // Parse dateStr for display
  const [y, m, d] = dateStr.split("-").map(Number);
  const dateObj = new Date(y, m - 1, d);
  const dayName = DAY_NAMES[dateObj.getDay()];
  const displayDate = `${dayName}, ${d} ${MONTH_NAMES_LONG[m - 1]} ${y}`;

  const handleQuickSelect = (mins: number) => {
    soundManager.playClick();
    setHours(Math.floor(mins / 60));
    setMinutes(mins % 60);
  };

  const handleLogTime = async () => {
    setSaving(true);
    soundManager.playClick();
    try {
      await onLogTime(totalMinutes);
    } finally {
      setSaving(false);
    }
  };

  const handleSkip = async () => {
    setSaving(true);
    soundManager.playClick();
    try {
      await onSkip();
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: "fixed",
          inset: 0,
          backgroundColor: "rgba(0, 0, 0, 0.45)",
          zIndex: 998,
          backdropFilter: "blur(2px)",
        }}
      />

      {/* Sidebar Panel */}
      <div
        style={{
          position: "fixed",
          top: 0,
          right: 0,
          bottom: 0,
          width: "380px",
          maxWidth: "100vw",
          backgroundColor: "var(--bg-card)",
          borderLeft: "1px solid var(--border-subtle)",
          zIndex: 999,
          display: "flex",
          flexDirection: "column",
          boxShadow: "-12px 0 40px rgba(0,0,0,0.5)",
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: "1.25rem 1.5rem",
            borderBottom: "1px solid var(--border-subtle)",
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: "1rem",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.4rem" }}>
              <Timer size={16} style={{ color: taskColor }} />
              <span style={{ fontSize: "0.72rem", fontWeight: 800, letterSpacing: "0.1em", textTransform: "uppercase", color: taskColor }}>
                Log Time Spent
              </span>
            </div>
            <h3
              style={{
                fontSize: "1.05rem",
                fontWeight: 900,
                color: "var(--text-primary)",
                lineHeight: 1.3,
              }}
            >
              {taskTitle}
            </h3>
            <div
              style={{
                marginTop: "0.35rem",
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
              }}
            >
              <span
                style={{
                  fontSize: "0.7rem",
                  fontWeight: 700,
                  color: taskColor,
                  backgroundColor: `${taskColor}15`,
                  border: `1px solid ${taskColor}40`,
                  padding: "0.1rem 0.4rem",
                  borderRadius: "4px",
                  textTransform: "capitalize",
                }}
              >
                {lifeArea}
              </span>
              <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 600 }}>
                {displayDate}
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              padding: "0.4rem",
              borderRadius: "8px",
              backgroundColor: "transparent",
              border: "none",
              color: "var(--text-muted)",
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, padding: "1.5rem", overflowY: "auto" }}>
          {/* Quick Times */}
          <div style={{ marginBottom: "1.5rem" }}>
            <p style={{ fontSize: "0.72rem", fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.65rem" }}>
              Quick Select
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.5rem" }}>
              {QUICK_TIMES.map(({ label, minutes: mins }) => {
                const isSelected = totalMinutes === mins;
                return (
                  <button
                    key={label}
                    onClick={() => handleQuickSelect(mins)}
                    style={{
                      padding: "0.55rem 0.25rem",
                      borderRadius: "8px",
                      fontSize: "0.82rem",
                      fontWeight: 800,
                      textAlign: "center",
                      backgroundColor: isSelected ? taskColor : "var(--bg-card-high)",
                      color: isSelected ? "#000" : "var(--text-secondary)",
                      border: isSelected ? "none" : "1px solid var(--border-subtle)",
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Time Input */}
          <div style={{ marginBottom: "1.5rem" }}>
            <p style={{ fontSize: "0.72rem", fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.65rem" }}>
              Custom Duration
            </p>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 700, display: "block", marginBottom: "0.3rem" }}>
                  Hours
                </label>
                <input
                  type="number"
                  min={0}
                  max={23}
                  value={hours}
                  onChange={(e) => setHours(Math.max(0, Math.min(23, parseInt(e.target.value) || 0)))}
                  style={{
                    width: "100%",
                    padding: "0.6rem 0.75rem",
                    borderRadius: "8px",
                    backgroundColor: "var(--bg-primary)",
                    border: "1px solid var(--border-subtle)",
                    color: "var(--text-primary)",
                    fontSize: "1.1rem",
                    fontWeight: 800,
                    textAlign: "center",
                  }}
                />
              </div>
              <span style={{ fontSize: "1.4rem", fontWeight: 900, color: "var(--text-muted)", marginTop: "1.2rem" }}>:</span>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 700, display: "block", marginBottom: "0.3rem" }}>
                  Minutes
                </label>
                <input
                  type="number"
                  min={0}
                  max={59}
                  value={minutes}
                  onChange={(e) => setMinutes(Math.max(0, Math.min(59, parseInt(e.target.value) || 0)))}
                  style={{
                    width: "100%",
                    padding: "0.6rem 0.75rem",
                    borderRadius: "8px",
                    backgroundColor: "var(--bg-primary)",
                    border: "1px solid var(--border-subtle)",
                    color: "var(--text-primary)",
                    fontSize: "1.1rem",
                    fontWeight: 800,
                    textAlign: "center",
                  }}
                />
              </div>
            </div>
          </div>

          {/* Total Preview */}
          <div
            style={{
              backgroundColor: `${taskColor}12`,
              border: `1px solid ${taskColor}35`,
              borderRadius: "12px",
              padding: "0.75rem 1rem",
              display: "flex",
              alignItems: "center",
              gap: "0.6rem",
              marginBottom: "1.5rem",
            }}
          >
            <Clock size={16} style={{ color: taskColor }} />
            <span style={{ fontWeight: 800, color: taskColor, fontSize: "0.95rem" }}>
              {totalMinutes > 0 ? (
                <>
                  {hours > 0 ? `${hours}h ` : ""}{minutes > 0 ? `${minutes}m` : ""}
                </>
              ) : (
                "0m"
              )}
              <span style={{ color: "var(--text-muted)", fontWeight: 600, fontSize: "0.8rem", marginLeft: "0.4rem" }}>
                {totalMinutes > 0 ? "total logged" : "logged (considered 0 unless changed)"}
              </span>
            </span>
          </div>
        </div>

        {/* Footer Actions */}
        <div
          style={{
            padding: "1.25rem 1.5rem",
            borderTop: "1px solid var(--border-subtle)",
            display: "flex",
            flexDirection: "column",
            gap: "0.65rem",
          }}
        >
          {/* Log Time + Complete */}
          <button
            onClick={handleLogTime}
            disabled={saving}
            style={{
              width: "100%",
              padding: "0.8rem",
              borderRadius: "10px",
              backgroundColor: taskColor,
              color: "#000",
              fontWeight: 800,
              fontSize: "0.92rem",
              border: "none",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.5rem",
              opacity: saving ? 0.6 : 1,
              transition: "all 0.15s ease",
            }}
          >
            <CheckCircle2 size={16} />
            {saving ? "Saving..." : totalMinutes > 0 ? "Log Time & Mark Done" : "Save 0 min & Mark Done"}
          </button>

          {/* Skip — just mark complete, no time */}
          <button
            onClick={handleSkip}
            disabled={saving}
            style={{
              width: "100%",
              padding: "0.75rem",
              borderRadius: "10px",
              backgroundColor: "transparent",
              color: "var(--text-secondary)",
              fontWeight: 700,
              fontSize: "0.88rem",
              border: "1px solid var(--border-subtle)",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.5rem",
              opacity: saving ? 0.6 : 1,
            }}
          >
            <SkipForward size={15} />
            Just Mark Done (No Time Log)
          </button>
        </div>
      </div>
    </>
  );
}
