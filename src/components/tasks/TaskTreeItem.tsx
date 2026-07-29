"use client";

import { useState } from "react";
import { ChevronRight, ChevronDown, Plus, Trash2, Flame } from "lucide-react";
import { TaskTreeNode } from "@/lib/task-tree";
import { soundManager } from "@/lib/sounds";

interface TaskTreeItemProps {
  node: TaskTreeNode;
  onToggleComplete: (taskId: string) => void;
  onAddSubtask: (parentTaskId: string) => void;
  onDeleteTask: (taskId: string) => void;
}

export default function TaskTreeItem({
  node,
  onToggleComplete,
  onAddSubtask,
  onDeleteTask,
}: TaskTreeItemProps) {
  const [expanded, setExpanded] = useState(true);

  const hasChildren = node.children && node.children.length > 0;

  const handleToggle = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation();
    onToggleComplete(node.id);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
      {/* Task Row */}
      <div
        style={{
          backgroundColor: "var(--bg-card)",
          padding: "0.85rem 1.1rem",
          borderRadius: "8px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderLeft: `4px solid var(--area-${node.lifeArea}, var(--accent-primary))`,
          transition: "background 0.15s ease",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flex: 1 }}>
          {/* Expand Toggle */}
          {hasChildren ? (
            <button
              onClick={() => {
                soundManager.playClick();
                setExpanded(!expanded);
              }}
              style={{ color: "var(--text-secondary)", display: "flex", alignItems: "center" }}
            >
              {expanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
            </button>
          ) : (
            <div style={{ width: "18px" }} />
          )}

          {/* Complete Checkbox */}
          <input
            type="checkbox"
            checked={node.completed}
            onChange={handleToggle}
            style={{ width: "18px", height: "18px", cursor: "pointer", accentColor: "var(--accent-primary)" }}
          />

          {/* Task Info */}
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span
                style={{
                  fontWeight: 500,
                  fontSize: "0.95rem",
                  textDecoration: node.completed ? "line-through" : "none",
                  color: node.completed ? "var(--text-muted)" : "var(--text-primary)",
                }}
              >
                {node.title}
              </span>

              {node.type === "habit" && (
                <span
                  style={{
                    fontSize: "0.75rem",
                    color: "#f59e0b",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.2rem",
                    fontWeight: 600,
                  }}
                >
                  <Flame size={12} /> {node.streakCount}d
                </span>
              )}
            </div>

            {/* Subtask Progress Bar for Parent Tasks */}
            {hasChildren && (
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginTop: "0.35rem" }}>
                <div
                  style={{
                    flex: 1,
                    maxWidth: "180px",
                    height: "6px",
                    backgroundColor: "var(--bg-primary)",
                    borderRadius: "3px",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${node.progressPercentage}%`,
                      height: "100%",
                      backgroundColor:
                        node.progressPercentage === 100 ? "var(--accent-success)" : "var(--accent-primary)",
                      transition: "width 0.3s ease",
                    }}
                  />
                </div>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                  {node.progressPercentage}% ({node.completedChildrenCount}/{node.totalChildrenCount} subtasks)
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Action Controls */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <span className="badge" style={{ backgroundColor: "rgba(255,255,255,0.05)" }}>
            {node.lifeArea}
          </span>

          <button
            onClick={() => {
              soundManager.playWhoosh();
              onAddSubtask(node.id);
            }}
            title="Add Subtask"
            style={{
              padding: "0.35rem 0.6rem",
              borderRadius: "4px",
              backgroundColor: "rgba(255,255,255,0.05)",
              color: "var(--text-secondary)",
              fontSize: "0.75rem",
              display: "flex",
              alignItems: "center",
              gap: "0.25rem",
            }}
          >
            <Plus size={14} /> Subtask
          </button>

          <button
            onClick={() => {
              soundManager.playError();
              onDeleteTask(node.id);
            }}
            title="Delete Task"
            style={{ padding: "0.35rem", color: "var(--text-muted)", borderRadius: "4px" }}
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      {/* Render Subtasks Recursively */}
      {hasChildren && expanded && (
        <div style={{ paddingLeft: "1.75rem", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          {node.children.map((childNode) => (
            <TaskTreeItem
              key={childNode.id}
              node={childNode}
              onToggleComplete={onToggleComplete}
              onAddSubtask={onAddSubtask}
              onDeleteTask={onDeleteTask}
            />
          ))}
        </div>
      )}
    </div>
  );
}
