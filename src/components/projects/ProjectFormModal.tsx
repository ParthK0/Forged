"use client";

import { useState, useEffect } from "react";
import { X, Plus, Trash2 } from "lucide-react";
import { soundManager } from "@/lib/sounds";
import { SKILL_CATEGORIES, SKILL_CATEGORY_MAP } from "@/lib/constants";

export interface ProjectRecord {
  id: string;
  title: string;
  description: string;
  skillCategory: string;
  techStack: string[];
  status: "planning" | "in_progress" | "completed" | "on_hold";
  repoUrl?: string | null;
  liveUrl?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

interface ProjectFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  defaultCategory?: string;
  editingProject?: ProjectRecord | null;
}

export default function ProjectFormModal({
  isOpen,
  onClose,
  onSuccess,
  defaultCategory = "frontend",
  editingProject = null,
}: ProjectFormModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [skillCategory, setSkillCategory] = useState(defaultCategory);
  const [status, setStatus] = useState<"planning" | "in_progress" | "completed" | "on_hold">("in_progress");
  const [techStack, setTechStack] = useState<string[]>([]);
  const [techInput, setTechInput] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [liveUrl, setLiveUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (editingProject) {
      setTitle(editingProject.title);
      setDescription(editingProject.description || "");
      setSkillCategory(editingProject.skillCategory || "frontend");
      setStatus(editingProject.status || "in_progress");
      setTechStack(editingProject.techStack || []);
      setRepoUrl(editingProject.repoUrl || "");
      setLiveUrl(editingProject.liveUrl || "");
    } else {
      setTitle("");
      setDescription("");
      setSkillCategory(defaultCategory);
      setStatus("in_progress");
      setTechStack([]);
      setRepoUrl("");
      setLiveUrl("");
    }
    setTechInput("");
  }, [editingProject, defaultCategory, isOpen]);

  if (!isOpen) return null;

  const handleAddTech = () => {
    const trimmed = techInput.trim();
    if (trimmed && !techStack.includes(trimmed)) {
      setTechStack([...techStack, trimmed]);
      setTechInput("");
    }
  };

  const handleRemoveTech = (itemToRemove: string) => {
    setTechStack(techStack.filter((item) => item !== itemToRemove));
  };

  const handleTechKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddTech();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setSubmitting(true);
    soundManager.playClick();

    try {
      const body = {
        title: title.trim(),
        description: description.trim(),
        skillCategory,
        status,
        techStack,
        repoUrl: repoUrl.trim() || null,
        liveUrl: liveUrl.trim() || null,
      };

      const url = editingProject ? `/api/projects/${editingProject.id}` : "/api/projects";
      const method = editingProject ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        soundManager.playCompletion();
        onSuccess();
        onClose();
      } else {
        soundManager.playError();
      }
    } catch (err) {
      soundManager.playError();
    } finally {
      setSubmitting(false);
    }
  };

  const selectedCatConfig = SKILL_CATEGORY_MAP.get(skillCategory);
  const accentColor = selectedCatConfig?.color || "#4ae176";

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(0, 0, 0, 0.8)",
        backdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 100,
        padding: "1rem",
      }}
    >
      <div
        style={{
          backgroundColor: "var(--bg-secondary)",
          border: "1px solid var(--border-color)",
          borderRadius: "18px",
          width: "100%",
          maxWidth: "580px",
          maxHeight: "90vh",
          overflowY: "auto",
          padding: "1.75rem",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.85)",
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
          <div>
            <h3 style={{ fontSize: "1.25rem", fontWeight: 800 }}>
              {editingProject ? "Edit Project" : "Forge New Project"}
            </h3>
            <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
              {editingProject ? "Update project specifications" : "Register a new showcase project into your skill matrix"}
            </p>
          </div>
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            style={{
              padding: "0.4rem",
              borderRadius: "8px",
              color: "var(--text-muted)",
              backgroundColor: "var(--bg-card)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
          {/* Title */}
          <div>
            <label style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "0.4rem", display: "block" }}>
              PROJECT TITLE *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Forged Habit Tracker & Dashboard"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={{
                width: "100%",
                padding: "0.7rem 0.85rem",
                borderRadius: "10px",
                border: "1px solid var(--border-color)",
                backgroundColor: "var(--bg-primary)",
                color: "var(--text-primary)",
                fontSize: "0.95rem",
              }}
            />
          </div>

          {/* Skill Category Selector */}
          <div>
            <label style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "0.4rem", display: "block" }}>
              SKILL DOMAIN
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.5rem" }}>
              {SKILL_CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const isSelected = skillCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      soundManager.playClick();
                      setSkillCategory(cat.id);
                    }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.5rem",
                      padding: "0.55rem 0.75rem",
                      borderRadius: "10px",
                      fontSize: "0.82rem",
                      fontWeight: 700,
                      backgroundColor: isSelected ? cat.bgColor : "var(--bg-card)",
                      color: isSelected ? cat.color : "var(--text-secondary)",
                      border: isSelected ? `2px solid ${cat.color}` : "1px solid var(--border-subtle)",
                      transition: "all 0.15s ease",
                    }}
                  >
                    <Icon size={16} style={{ color: isSelected ? cat.color : "var(--text-muted)" }} />
                    <span>{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Status Selector */}
          <div>
            <label style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "0.4rem", display: "block" }}>
              DEVELOPMENT STATUS
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.4rem" }}>
              {[
                { id: "in_progress", label: "In Progress", color: "#4d8eff" },
                { id: "completed", label: "Completed", color: "#4ae176" },
                { id: "planning", label: "Planning", color: "#f59e0b" },
                { id: "on_hold", label: "On Hold", color: "#9ca3af" },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    soundManager.playClick();
                    setStatus(st.id as any);
                  }}
                  style={{
                    padding: "0.5rem",
                    borderRadius: "8px",
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    backgroundColor: status === st.id ? st.color + "22" : "var(--bg-card)",
                    color: status === st.id ? st.color : "var(--text-muted)",
                    border: status === st.id ? `2px solid ${st.color}` : "1px solid var(--border-subtle)",
                  }}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* Description */}
          <div>
            <label style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "0.4rem", display: "block" }}>
              DETAILS & DESCRIPTION
            </label>
            <textarea
              rows={3}
              placeholder="Describe core features, architecture, key challenges solved..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              style={{
                width: "100%",
                padding: "0.7rem 0.85rem",
                borderRadius: "10px",
                border: "1px solid var(--border-color)",
                backgroundColor: "var(--bg-primary)",
                color: "var(--text-primary)",
                fontSize: "0.88rem",
                resize: "vertical",
                fontFamily: "inherit",
              }}
            />
          </div>

          {/* Tech Stack Chips Input */}
          <div>
            <label style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "0.4rem", display: "block" }}>
              TECH STACK & TOOLS
            </label>

            <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.5rem" }}>
              <input
                type="text"
                placeholder="e.g. Next.js, TypeScript, Drizzle ORM"
                value={techInput}
                onChange={(e) => setTechInput(e.target.value)}
                onKeyDown={handleTechKeyDown}
                style={{
                  flex: 1,
                  padding: "0.6rem 0.85rem",
                  borderRadius: "8px",
                  border: "1px solid var(--border-color)",
                  backgroundColor: "var(--bg-primary)",
                  color: "var(--text-primary)",
                  fontSize: "0.85rem",
                }}
              />
              <button
                type="button"
                onClick={handleAddTech}
                style={{
                  backgroundColor: "var(--bg-card)",
                  border: "1px solid var(--border-color)",
                  color: "var(--text-primary)",
                  padding: "0.6rem 1rem",
                  borderRadius: "8px",
                  fontWeight: 700,
                  fontSize: "0.82rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.3rem",
                }}
              >
                <Plus size={15} /> Add
              </button>
            </div>

            {/* Chips render */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
              {techStack.map((tech) => (
                <span
                  key={tech}
                  style={{
                    backgroundColor: "rgba(99, 102, 241, 0.15)",
                    border: "1px solid rgba(99, 102, 241, 0.3)",
                    color: "var(--accent-primary)",
                    padding: "0.25rem 0.6rem",
                    borderRadius: "6px",
                    fontSize: "0.78rem",
                    fontWeight: 600,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.35rem",
                  }}
                >
                  {tech}
                  <button
                    type="button"
                    onClick={() => handleRemoveTech(tech)}
                    style={{
                      border: "none",
                      background: "none",
                      color: "var(--text-muted)",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      padding: 0,
                    }}
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* URLs */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
            <div>
              <label style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "0.35rem", display: "block" }}>
                REPOSITORY URL (OPTIONAL)
              </label>
              <input
                type="url"
                placeholder="https://github.com/..."
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                style={{
                  width: "100%",
                  padding: "0.6rem 0.8rem",
                  borderRadius: "8px",
                  border: "1px solid var(--border-color)",
                  backgroundColor: "var(--bg-primary)",
                  color: "var(--text-primary)",
                  fontSize: "0.82rem",
                }}
              />
            </div>

            <div>
              <label style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "0.35rem", display: "block" }}>
                LIVE DEMO URL (OPTIONAL)
              </label>
              <input
                type="url"
                placeholder="https://myproject.verce.app"
                value={liveUrl}
                onChange={(e) => setLiveUrl(e.target.value)}
                style={{
                  width: "100%",
                  padding: "0.6rem 0.8rem",
                  borderRadius: "8px",
                  border: "1px solid var(--border-color)",
                  backgroundColor: "var(--bg-primary)",
                  color: "var(--text-primary)",
                  fontSize: "0.82rem",
                }}
              />
            </div>
          </div>

          {/* Actions */}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: "0.65rem 1.2rem",
                borderRadius: "10px",
                border: "1px solid var(--border-color)",
                color: "var(--text-secondary)",
                fontWeight: 600,
                fontSize: "0.85rem",
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              style={{
                padding: "0.65rem 1.6rem",
                borderRadius: "10px",
                backgroundColor: accentColor,
                color: "#000",
                fontWeight: 800,
                fontSize: "0.85rem",
              }}
            >
              {submitting ? "Saving..." : editingProject ? "Update Project" : "Forge Project"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
