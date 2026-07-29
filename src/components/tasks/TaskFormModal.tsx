"use client";

import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { soundManager } from "@/lib/sounds";

interface TaskFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  parentTaskId?: string | null;
  allTasks?: { id: string; title: string }[];
}

const LIFE_AREAS = [
  "coding",
  "fitness",
  "learning",
  "finance",
  "social",
  "health",
  "career",
  "creative",
];

export default function TaskFormModal({
  isOpen,
  onClose,
  onSuccess,
  parentTaskId = null,
  allTasks = [],
}: TaskFormModalProps) {
  const [title, setTitle] = useState("");
  const [lifeArea, setLifeArea] = useState("coding");
  const [type, setType] = useState("task");
  const [dueDate, setDueDate] = useState(new Date().toISOString().split("T")[0]);
  const [selectedParentId, setSelectedParentId] = useState<string | null>(parentTaskId);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setSelectedParentId(parentTaskId);
  }, [parentTaskId]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setSubmitting(true);
    soundManager.playClick();

    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          lifeArea,
          type,
          dueDate,
          parentTaskId: selectedParentId || null,
        }),
      });

      if (res.ok) {
        setTitle("");
        onSuccess();
        onClose();
      }
    } catch (err) {
      soundManager.playError();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(0, 0, 0, 0.7)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 100,
      }}
    >
      <div
        style={{
          backgroundColor: "var(--bg-secondary)",
          border: "1px solid var(--border-color)",
          borderRadius: "12px",
          width: "100%",
          maxWidth: "480px",
          padding: "1.5rem",
          boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.5)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
          <h3 style={{ fontSize: "1.2rem", fontWeight: 600 }}>
            {selectedParentId ? "Add Subtask" : "Create New Task"}
          </h3>
          <button onClick={onClose} style={{ color: "var(--text-secondary)" }}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div>
            <label style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: "0.35rem", display: "block" }}>
              Task Title
            </label>
            <input
              type="text"
              required
              placeholder="e.g., Design database schema for user profiles"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={{
                width: "100%",
                padding: "0.65rem 0.85rem",
                borderRadius: "6px",
                border: "1px solid var(--border-color)",
                backgroundColor: "var(--bg-primary)",
                color: "var(--text-primary)",
              }}
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <div>
              <label style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: "0.35rem", display: "block" }}>
                Life Area
              </label>
              <select
                value={lifeArea}
                onChange={(e) => setLifeArea(e.target.value)}
                style={{
                  width: "100%",
                  padding: "0.65rem 0.85rem",
                  borderRadius: "6px",
                  border: "1px solid var(--border-color)",
                  backgroundColor: "var(--bg-primary)",
                  color: "var(--text-primary)",
                }}
              >
                {LIFE_AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area.charAt(0).toUpperCase() + area.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: "0.35rem", display: "block" }}>
                Type
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                style={{
                  width: "100%",
                  padding: "0.65rem 0.85rem",
                  borderRadius: "6px",
                  border: "1px solid var(--border-color)",
                  backgroundColor: "var(--bg-primary)",
                  color: "var(--text-primary)",
                }}
              >
                <option value="task">Single Task</option>
                <option value="habit">Recurring Habit</option>
                <option value="event">Event</option>
              </select>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <div>
              <label style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: "0.35rem", display: "block" }}>
                Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                style={{
                  width: "100%",
                  padding: "0.65rem 0.85rem",
                  borderRadius: "6px",
                  border: "1px solid var(--border-color)",
                  backgroundColor: "var(--bg-primary)",
                  color: "var(--text-primary)",
                }}
              />
            </div>

            <div>
              <label style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: "0.35rem", display: "block" }}>
                Parent Task
              </label>
              <select
                value={selectedParentId || ""}
                onChange={(e) => setSelectedParentId(e.target.value || null)}
                style={{
                  width: "100%",
                  padding: "0.65rem 0.85rem",
                  borderRadius: "6px",
                  border: "1px solid var(--border-color)",
                  backgroundColor: "var(--bg-primary)",
                  color: "var(--text-primary)",
                }}
              >
                <option value="">None (Top-Level Task)</option>
                {allTasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "1rem" }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: "0.6rem 1rem",
                borderRadius: "6px",
                border: "1px solid var(--border-color)",
                color: "var(--text-secondary)",
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              style={{
                padding: "0.6rem 1.25rem",
                borderRadius: "6px",
                backgroundColor: "var(--accent-primary)",
                color: "#fff",
                fontWeight: 600,
              }}
            >
              {submitting ? "Saving..." : "Save Task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
