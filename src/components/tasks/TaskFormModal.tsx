"use client";

import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { soundManager } from "@/lib/sounds";
import { LIFE_AREAS, LIFE_AREA_MAP } from "@/lib/constants";
import { TaskRecord } from "@/lib/task-tree";

interface TaskFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  parentTaskId?: string | null;
  allTasks?: { id: string; title: string }[];
  defaultScope?: string;
  defaultMonthScope?: string;
  editingTask?: TaskRecord | null;
}

export default function TaskFormModal({
  isOpen,
  onClose,
  onSuccess,
  parentTaskId = null,
  allTasks = [],
  defaultScope = "daily",
  defaultMonthScope,
  editingTask = null,
}: TaskFormModalProps) {
  const [title, setTitle] = useState("");
  const [lifeArea, setLifeArea] = useState("coding");
  const [type, setType] = useState("task");
  const [taskScope, setTaskScope] = useState(defaultScope);
  const [yearScope, setYearScope] = useState("3rd-year");
  const [deadlineType, setDeadlineType] = useState("by");
  const [monthScope, setMonthScope] = useState(
    defaultMonthScope || new Date().toISOString().substring(0, 7)
  );
  const [dueDate, setDueDate] = useState(new Date().toISOString().split("T")[0]);
  const [scheduledTime, setScheduledTime] = useState("");
  const [estimatedDuration, setEstimatedDuration] = useState<number | "">(30);
  const [selectedParentId, setSelectedParentId] = useState<string | null>(parentTaskId);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (editingTask) {
      setTitle(editingTask.title);
      setLifeArea(editingTask.lifeArea || "coding");
      setType(editingTask.type || "task");
      setTaskScope(editingTask.taskScope || "daily");
      setYearScope(editingTask.yearScope || "3rd-year");
      setDeadlineType(editingTask.deadlineType || "by");
      setMonthScope(editingTask.monthScope || new Date().toISOString().substring(0, 7));
      setDueDate(editingTask.dueDate || new Date().toISOString().split("T")[0]);
      setScheduledTime(editingTask.scheduledTime || "");
      setEstimatedDuration(editingTask.estimatedDuration ?? 30);
      setSelectedParentId(editingTask.parentTaskId || null);
    } else {
      setTitle("");
      setSelectedParentId(parentTaskId);
      setTaskScope(defaultScope);
      setScheduledTime("");
      setEstimatedDuration(30);
    }
  }, [editingTask, parentTaskId, defaultScope, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setSubmitting(true);
    soundManager.playClick();

    try {
      const body: any = {
        title: title.trim(),
        lifeArea,
        type: taskScope === "monthly" ? "habit" : type,
        taskScope,
        parentTaskId: selectedParentId || null,
      };

      if (taskScope === "yearly") {
        body.yearScope = yearScope;
        if (yearScope === "3rd-year") {
          body.dueDate = "2027-07-31";
        } else {
          body.dueDate = "2028-07-31";
        }
      } else if (taskScope === "monthly") {
        body.monthScope = monthScope;
      } else {
        body.dueDate = dueDate;
        body.deadlineType = deadlineType;
        body.scheduledTime = scheduledTime.trim() ? scheduledTime.trim() : null;
        body.estimatedDuration = estimatedDuration !== "" ? Number(estimatedDuration) : null;
      }

      const url = editingTask ? `/api/tasks/${editingTask.id}` : "/api/tasks";
      const method = editingTask ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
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

  const selectedAreaColor = LIFE_AREA_MAP.get(lifeArea)?.color || "#4ae176";

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(0, 0, 0, 0.75)",
        backdropFilter: "blur(6px)",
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
          borderRadius: "16px",
          width: "100%",
          maxWidth: "520px",
          padding: "1.75rem",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.7)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
          <h3 style={{ fontSize: "1.2rem", fontWeight: 800 }}>
            {editingTask
              ? "Edit Task"
              : selectedParentId
              ? "Add Subtask"
              : taskScope === "yearly"
              ? "New Yearly Goal"
              : taskScope === "monthly"
              ? "New Monthly Habit"
              : "New Task"}
          </h3>
          <button onClick={onClose} style={{ color: "var(--text-secondary)" }}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {!selectedParentId && !editingTask && (
            <div>
              <label style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "0.4rem", display: "block" }}>
                TASK SCOPE
              </label>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                {[
                  { id: "daily", label: "Daily Task" },
                  { id: "monthly", label: "Monthly Habit" },
                  { id: "yearly", label: "Yearly Goal" },
                ].map((scope) => (
                  <button
                    key={scope.id}
                    type="button"
                    onClick={() => setTaskScope(scope.id)}
                    style={{
                      flex: 1,
                      padding: "0.55rem",
                      borderRadius: "8px",
                      fontSize: "0.82rem",
                      fontWeight: 700,
                      backgroundColor: taskScope === scope.id ? "var(--accent-blue)" : "var(--bg-card)",
                      color: taskScope === scope.id ? "#00285d" : "var(--text-secondary)",
                      border: taskScope === scope.id ? "none" : "1px solid var(--border-color)",
                    }}
                  >
                    {scope.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "0.4rem", display: "block" }}>
              TITLE
            </label>
            <input
              type="text"
              required
              placeholder={
                taskScope === "yearly"
                  ? "e.g., Master System Design"
                  : taskScope === "monthly"
                  ? "e.g., Morning 30-min Coding"
                  : "e.g., Fix Auth Bug #142"
              }
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={{
                width: "100%",
                padding: "0.7rem 0.85rem",
                borderRadius: "8px",
                border: "1px solid var(--border-color)",
                backgroundColor: "var(--bg-primary)",
                color: "var(--text-primary)",
                fontSize: "0.95rem",
              }}
            />
          </div>

          <div>
            <label style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "0.4rem", display: "block" }}>
              LIFE AREA
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.4rem" }}>
              {LIFE_AREAS.map((area) => (
                <button
                  key={area.id}
                  type="button"
                  onClick={() => setLifeArea(area.id)}
                  style={{
                    padding: "0.45rem",
                    borderRadius: "8px",
                    fontSize: "0.75rem",
                    fontWeight: 700,
                    backgroundColor: lifeArea === area.id ? area.color + "25" : "var(--bg-card)",
                    color: lifeArea === area.id ? area.color : "var(--text-secondary)",
                    border: lifeArea === area.id ? `2px solid ${area.color}` : "1px solid var(--border-color)",
                  }}
                >
                  {area.name.split(" ")[0]}
                </button>
              ))}
            </div>
          </div>

          {taskScope === "yearly" && (
            <div>
              <label style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "0.4rem", display: "block" }}>
                ACADEMIC YEAR
              </label>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                {[
                  { id: "3rd-year", label: "3rd Year" },
                  { id: "4th-year", label: "4th Year" },
                ].map((yr) => (
                  <button
                    key={yr.id}
                    type="button"
                    onClick={() => setYearScope(yr.id)}
                    style={{
                      flex: 1,
                      padding: "0.55rem",
                      borderRadius: "8px",
                      fontSize: "0.8rem",
                      fontWeight: 700,
                      backgroundColor: yearScope === yr.id ? "var(--accent-blue)" : "var(--bg-card)",
                      color: yearScope === yr.id ? "#00285d" : "var(--text-secondary)",
                      border: yearScope === yr.id ? "none" : "1px solid var(--border-color)",
                    }}
                  >
                    {yr.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {taskScope === "monthly" && (
            <div>
              <label style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "0.4rem", display: "block" }}>
                MONTH
              </label>
              <input
                type="month"
                value={monthScope}
                onChange={(e) => setMonthScope(e.target.value)}
                style={{
                  width: "100%",
                  padding: "0.65rem 0.85rem",
                  borderRadius: "8px",
                  border: "1px solid var(--border-color)",
                  backgroundColor: "var(--bg-primary)",
                  color: "var(--text-primary)",
                }}
              />
            </div>
          )}

          {taskScope === "daily" && (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                <div>
                  <label style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "0.4rem", display: "block" }}>
                    DUE DATE
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "0.65rem 0.85rem",
                      borderRadius: "8px",
                      border: "1px solid var(--border-color)",
                      backgroundColor: "var(--bg-primary)",
                      color: "var(--text-primary)",
                    }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "0.4rem", display: "block" }}>
                    DEADLINE TYPE
                  </label>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button
                      type="button"
                      onClick={() => setDeadlineType("by")}
                      style={{
                        flex: 1,
                        padding: "0.55rem",
                        borderRadius: "8px",
                        fontSize: "0.78rem",
                        fontWeight: 700,
                        backgroundColor: deadlineType === "by" ? "var(--accent-blue)" : "var(--bg-card)",
                        color: deadlineType === "by" ? "#00285d" : "var(--text-secondary)",
                        border: deadlineType === "by" ? "none" : "1px solid var(--border-color)",
                      }}
                    >
                      BY Date
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeadlineType("on")}
                      style={{
                        flex: 1,
                        padding: "0.55rem",
                        borderRadius: "8px",
                        fontSize: "0.78rem",
                        fontWeight: 700,
                        backgroundColor: deadlineType === "on" ? "var(--accent-blue)" : "var(--bg-card)",
                        color: deadlineType === "on" ? "#00285d" : "var(--text-secondary)",
                        border: deadlineType === "on" ? "none" : "1px solid var(--border-color)",
                      }}
                    >
                      ON Date
                    </button>
                  </div>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                <div>
                  <label style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "0.4rem", display: "block" }}>
                    TIMELINE TIME (OPTIONAL)
                  </label>
                  <input
                    type="time"
                    value={scheduledTime}
                    onChange={(e) => setScheduledTime(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "0.65rem 0.85rem",
                      borderRadius: "8px",
                      border: "1px solid var(--border-color)",
                      backgroundColor: "var(--bg-primary)",
                      color: "var(--text-primary)",
                    }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "0.4rem", display: "block" }}>
                    DURATION (MINUTES)
                  </label>
                  <input
                    type="number"
                    min="5"
                    step="5"
                    placeholder="30"
                    value={estimatedDuration}
                    onChange={(e) => setEstimatedDuration(e.target.value ? Number(e.target.value) : "")}
                    style={{
                      width: "100%",
                      padding: "0.65rem 0.85rem",
                      borderRadius: "8px",
                      border: "1px solid var(--border-color)",
                      backgroundColor: "var(--bg-primary)",
                      color: "var(--text-primary)",
                    }}
                  />
                </div>
              </div>
            </>
          )}

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: "0.6rem 1rem",
                borderRadius: "8px",
                border: "1px solid var(--border-color)",
                color: "var(--text-secondary)",
                fontWeight: 600,
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              style={{
                padding: "0.6rem 1.5rem",
                borderRadius: "8px",
                backgroundColor: selectedAreaColor,
                color: "#000",
                fontWeight: 800,
              }}
            >
              {submitting ? "Saving..." : editingTask ? "Update" : "Forge It"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
