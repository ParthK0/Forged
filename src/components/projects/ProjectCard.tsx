"use client";

import { useState } from "react";
import {
  ExternalLink,
  GitBranch,
  Edit2,
  Trash2,
  ChevronDown,
  ChevronUp,
  Code2,
  Calendar,
} from "lucide-react";
import { soundManager } from "@/lib/sounds";
import { SKILL_CATEGORY_MAP } from "@/lib/constants";
import { ProjectRecord } from "./ProjectFormModal";
import ConfirmDialog from "@/components/ConfirmDialog";

interface ProjectCardProps {
  project: ProjectRecord;
  onEdit: (project: ProjectRecord) => void;
  onDelete: (id: string) => void;
}

const STATUS_CONFIG: Record<
  string,
  { label: string; color: string; bg: string }
> = {
  in_progress: { label: "In Progress", color: "#4d8eff", bg: "rgba(77, 142, 255, 0.15)" },
  completed: { label: "Completed", color: "#4ae176", bg: "rgba(74, 225, 118, 0.15)" },
  planning: { label: "Planning", color: "#f59e0b", bg: "rgba(245, 158, 11, 0.15)" },
  on_hold: { label: "On Hold", color: "#9ca3af", bg: "rgba(156, 163, 175, 0.15)" },
};

export default function ProjectCard({ project, onEdit, onDelete }: ProjectCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);

  const categoryConfig = SKILL_CATEGORY_MAP.get(project.skillCategory);
  const Icon = categoryConfig?.icon || Code2;
  const cardColor = categoryConfig?.color || "#4ae176";

  const statusInfo = STATUS_CONFIG[project.status] || STATUS_CONFIG["in_progress"];

  const handleToggleExpand = () => {
    soundManager.playClick();
    setExpanded(!expanded);
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    soundManager.playClick();
    setShowConfirmDelete(true);
  };

  const handleConfirmDelete = () => {
    soundManager.playClick();
    onDelete(project.id);
    setShowConfirmDelete(false);
  };

  return (
    <>
      <div
        style={{
          backgroundColor: "var(--bg-card)",
          borderRadius: "16px",
          border: "1px solid var(--border-subtle)",
          position: "relative",
          overflow: "hidden",
          transition: "all 0.25s ease",
          boxShadow: expanded ? "0 10px 30px -10px rgba(0,0,0,0.5)" : "none",
        }}
      >
        {/* Left Skill Color Accent Line */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "4px",
            height: "100%",
            backgroundColor: cardColor,
          }}
        />

        {/* Card Main Bar */}
        <div
          onClick={handleToggleExpand}
          style={{
            padding: "1.25rem 1.5rem",
            cursor: "pointer",
            display: "flex",
            flexDirection: "column",
            gap: "0.85rem",
          }}
        >
          {/* Top Row: Category Badge & Status */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.45rem",
                fontSize: "0.75rem",
                fontWeight: 700,
                color: cardColor,
                backgroundColor: categoryConfig?.bgColor || "rgba(74, 225, 118, 0.15)",
                padding: "0.3rem 0.65rem",
                borderRadius: "8px",
                border: `1px solid ${cardColor}30`,
              }}
            >
              <Icon size={14} />
              <span>{categoryConfig?.name || project.skillCategory}</span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span
                style={{
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  color: statusInfo.color,
                  backgroundColor: statusInfo.bg,
                  padding: "0.25rem 0.6rem",
                  borderRadius: "6px",
                  border: `1px solid ${statusInfo.color}30`,
                }}
              >
                {statusInfo.label}
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleToggleExpand();
                }}
                style={{
                  color: "var(--text-muted)",
                  padding: "0.2rem",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </button>
            </div>
          </div>

          {/* Title & Description Preview */}
          <div>
            <h4
              style={{
                fontSize: "1.15rem",
                fontWeight: 800,
                color: "var(--text-primary)",
                letterSpacing: "-0.01em",
              }}
            >
              {project.title}
            </h4>
            {project.description && (
              <p
                style={{
                  fontSize: "0.85rem",
                  color: "var(--text-secondary)",
                  marginTop: "0.35rem",
                  lineHeight: 1.45,
                  display: expanded ? "block" : "-webkit-box",
                  WebkitLineClamp: expanded ? "none" : 2,
                  WebkitBoxOrient: "vertical",
                  overflow: "hidden",
                }}
              >
                {project.description}
              </p>
            )}
          </div>

          {/* Tech Stack Chips */}
          {project.techStack && project.techStack.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", marginTop: "0.2rem" }}>
              {project.techStack.map((tech) => (
                <span
                  key={tech}
                  style={{
                    fontSize: "0.72rem",
                    fontWeight: 600,
                    backgroundColor: "var(--bg-card-high)",
                    color: "var(--text-secondary)",
                    padding: "0.2rem 0.55rem",
                    borderRadius: "6px",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  {tech}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Expanded Details & Actions Panel */}
        {expanded && (
          <div
            style={{
              padding: "1rem 1.5rem 1.25rem 1.5rem",
              borderTop: "1px solid var(--border-subtle)",
              backgroundColor: "rgba(15, 23, 42, 0.4)",
              display: "flex",
              flexDirection: "column",
              gap: "1rem",
            }}
          >
            {/* External Links */}
            {(project.repoUrl || project.liveUrl) && (
              <div style={{ display: "flex", gap: "0.85rem" }}>
                {project.repoUrl && (
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.4rem",
                      fontSize: "0.8rem",
                      fontWeight: 700,
                      color: "var(--text-primary)",
                      backgroundColor: "var(--bg-card-high)",
                      padding: "0.45rem 0.85rem",
                      borderRadius: "8px",
                      border: "1px solid var(--border-color)",
                      textDecoration: "none",
                    }}
                  >
                    <GitBranch size={15} />
                    <span>Repository</span>
                  </a>
                )}
                {project.liveUrl && (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.4rem",
                      fontSize: "0.8rem",
                      fontWeight: 700,
                      color: "#00285d",
                      backgroundColor: "var(--accent-blue)",
                      padding: "0.45rem 0.85rem",
                      borderRadius: "8px",
                      textDecoration: "none",
                    }}
                  >
                    <ExternalLink size={15} />
                    <span>Live Demo</span>
                  </a>
                )}
              </div>
            )}

            {/* Bottom Actions Bar */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginTop: "0.25rem",
                paddingTop: "0.75rem",
                borderTop: "1px dashed var(--border-subtle)",
              }}
            >
              <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: "0.3rem" }}>
                <Calendar size={12} />
                <span>Added {project.createdAt ? new Date(project.createdAt).toLocaleDateString() : "Recently"}</span>
              </div>

              <div style={{ display: "flex", gap: "0.5rem" }}>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    soundManager.playClick();
                    onEdit(project);
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.35rem",
                    padding: "0.4rem 0.75rem",
                    borderRadius: "8px",
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    backgroundColor: "var(--bg-card-high)",
                    color: "var(--text-secondary)",
                    border: "1px solid var(--border-color)",
                  }}
                >
                  <Edit2 size={13} />
                  <span>Edit</span>
                </button>

                <button
                  onClick={handleDeleteClick}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.35rem",
                    padding: "0.4rem 0.75rem",
                    borderRadius: "8px",
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    backgroundColor: "rgba(255, 179, 173, 0.12)",
                    color: "var(--accent-red)",
                    border: "1px solid rgba(255, 179, 173, 0.25)",
                  }}
                >
                  <Trash2 size={13} />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Confirm Delete Dialog */}
      <ConfirmDialog
        isOpen={showConfirmDelete}
        title="Delete Project"
        message={`Are you sure you want to delete "${project.title}"? This action cannot be undone.`}
        confirmLabel="Delete Project"
        onConfirm={handleConfirmDelete}
        onCancel={() => setShowConfirmDelete(false)}
      />
    </>
  );
}
