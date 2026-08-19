"use client";

import { useState, useEffect, useMemo } from "react";
import {
  FolderKanban,
  Plus,
  Search,
  Filter,
  Layers,
  CheckCircle2,
  Clock,
  Sparkles,
  Code2,
  ExternalLink,
  GitBranch,
  Edit2,
  Trash2,
  Calendar,
  ChevronDown,
  Activity,
  Cpu,
} from "lucide-react";
import { soundManager } from "@/lib/sounds";
import { SKILL_CATEGORIES, SKILL_CATEGORY_MAP } from "@/lib/constants";
import ProjectFormModal, { ProjectRecord } from "@/components/projects/ProjectFormModal";
import ConfirmDialog from "@/components/ConfirmDialog";

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; progress: number }> = {
  in_progress: { label: "In Progress", color: "#4d8eff", bg: "rgba(77, 142, 255, 0.12)", progress: 65 },
  completed: { label: "Completed", color: "#4ae176", bg: "rgba(74, 225, 118, 0.12)", progress: 100 },
  planning: { label: "Planning", color: "#f59e0b", bg: "rgba(245, 158, 11, 0.12)", progress: 30 },
  on_hold: { label: "On Hold", color: "#9ca3af", bg: "rgba(156, 163, 175, 0.12)", progress: 15 },
};

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [expandedProjectIds, setExpandedProjectIds] = useState<Set<string>>(new Set());
  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(null);

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectRecord | null>(null);

  const fetchProjects = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/projects");
      if (res.ok) {
        const data = await res.json();
        setProjects(data);
      }
    } catch (err) {
      console.error("Failed to load projects:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleCreateNew = () => {
    soundManager.playWhoosh();
    setEditingProject(null);
    setIsModalOpen(true);
  };

  const handleEditProject = (e: React.MouseEvent, project: ProjectRecord) => {
    e.stopPropagation();
    soundManager.playWhoosh();
    setEditingProject(project);
    setIsModalOpen(true);
  };

  const handleDeleteProject = async (id: string) => {
    try {
      const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
      if (res.ok) {
        soundManager.playCompletion();
        setDeletingProjectId(null);
        fetchProjects();
      } else {
        soundManager.playError();
      }
    } catch {
      soundManager.playError();
    }
  };

  const toggleExpand = (id: string) => {
    soundManager.playClick();
    setExpandedProjectIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const filteredProjects = useMemo(() => {
    return projects.filter((proj) => {
      if (activeCategory !== "all" && proj.skillCategory !== activeCategory) return false;
      if (statusFilter !== "all" && proj.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          proj.title.toLowerCase().includes(q) ||
          proj.description?.toLowerCase().includes(q) ||
          proj.techStack?.some((t) => t.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [projects, activeCategory, statusFilter, searchQuery]);

  const totalCount = projects.length;
  const inProgressCount = projects.filter((p) => p.status === "in_progress").length;
  const completedCount = projects.filter((p) => p.status === "completed").length;
  const categoriesCount = new Set(projects.map((p) => p.skillCategory)).size;

  const projectToDelete = useMemo(() => {
    return projects.find((p) => p.id === deletingProjectId) || null;
  }, [projects, deletingProjectId]);

  return (
    <div style={{ maxWidth: "1120px", margin: "0 auto", paddingBottom: "4rem" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.75rem" }}>
        <div>
          <h2 style={{ fontSize: "1.65rem", fontWeight: 800, letterSpacing: "-0.03em", color: "var(--text-primary)" }}>
            Project Portfolio
          </h2>
          <p style={{ color: "var(--text-secondary)", marginTop: "0.25rem", fontSize: "0.88rem" }}>
            Linear-style task tracking and code deliverables across engineering domains
          </p>
        </div>
        <button
          onClick={handleCreateNew}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.45rem",
            backgroundColor: "var(--accent-blue)",
            color: "#00285d",
            padding: "0.6rem 1.15rem",
            borderRadius: "10px",
            fontWeight: 800,
            fontSize: "0.88rem",
            border: "none",
            cursor: "pointer",
            transition: "all 0.18s ease",
            boxShadow: "0 2px 10px rgba(77, 142, 255, 0.25)",
          }}
        >
          <Plus size={16} />
          <span>New Project</span>
        </button>
      </div>

      {/* Top Metrics Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.85rem", marginBottom: "1.5rem" }}>
        {[
          { label: "TOTAL PROJECTS", value: totalCount, icon: <FolderKanban size={18} />, color: "var(--accent-primary)", bg: "rgba(99,102,241,0.1)" },
          { label: "IN PROGRESS", value: inProgressCount, icon: <Clock size={18} />, color: "var(--accent-blue)", bg: "rgba(77,142,255,0.1)" },
          { label: "SHIPPED", value: completedCount, icon: <CheckCircle2 size={18} />, color: "var(--accent-green)", bg: "rgba(74,225,118,0.1)" },
          { label: "DOMAINS", value: categoriesCount, icon: <Layers size={18} />, color: "#8b5cf6", bg: "rgba(139,92,246,0.1)" },
        ].map((m) => (
          <div
            key={m.label}
            style={{
              backgroundColor: "var(--bg-card)",
              borderRadius: "14px",
              padding: "0.9rem 1.1rem",
              border: "1px solid var(--border-subtle)",
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
            }}
          >
            <div style={{ padding: "0.5rem", backgroundColor: m.bg, borderRadius: "9px", color: m.color, display: "flex" }}>{m.icon}</div>
            <div>
              <div style={{ fontSize: "0.66rem", color: "var(--text-muted)", fontWeight: 700, letterSpacing: "0.07em" }}>{m.label}</div>
              <div style={{ fontSize: "1.25rem", fontWeight: 800, marginTop: "0.05rem", color: "var(--text-primary)" }}>{m.value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Skill Tabs */}
      <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", marginBottom: "1rem", overflowX: "auto", paddingBottom: "0.2rem" }}>
        <button
          onClick={() => {
            soundManager.playClick();
            setActiveCategory("all");
          }}
          style={{
            padding: "0.45rem 0.85rem",
            borderRadius: "9px",
            fontSize: "0.82rem",
            fontWeight: 700,
            backgroundColor: activeCategory === "all" ? "var(--accent-blue)" : "var(--bg-card)",
            color: activeCategory === "all" ? "#00285d" : "var(--text-secondary)",
            border: activeCategory === "all" ? "none" : "1px solid var(--border-subtle)",
            display: "flex",
            alignItems: "center",
            gap: "0.4rem",
            whiteSpace: "nowrap",
            cursor: "pointer",
          }}
        >
          <Code2 size={14} />
          <span>All ({totalCount})</span>
        </button>
        {SKILL_CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const count = projects.filter((p) => p.skillCategory === cat.id).length;
          const sel = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => {
                soundManager.playClick();
                setActiveCategory(cat.id);
              }}
              style={{
                padding: "0.45rem 0.85rem",
                borderRadius: "9px",
                fontSize: "0.82rem",
                fontWeight: 700,
                backgroundColor: sel ? cat.bgColor : "var(--bg-card)",
                color: sel ? cat.color : "var(--text-secondary)",
                border: sel ? `1.5px solid ${cat.color}` : "1px solid var(--border-subtle)",
                display: "flex",
                alignItems: "center",
                gap: "0.4rem",
                whiteSpace: "nowrap",
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
            >
              <Icon size={14} />
              <span>{cat.name}</span>
              <span
                style={{
                  fontSize: "0.68rem",
                  padding: "0.08rem 0.4rem",
                  borderRadius: "5px",
                  backgroundColor: sel ? cat.color + "25" : "var(--bg-card-high)",
                  color: sel ? cat.color : "var(--text-muted)",
                  fontWeight: 800,
                }}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Status Filter */}
      <div style={{ display: "flex", gap: "0.75rem", marginBottom: "1.25rem", alignItems: "center" }}>
        <div style={{ flex: 1, position: "relative" }}>
          <Search size={15} style={{ position: "absolute", left: "0.8rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
          <input
            type="text"
            placeholder="Filter projects by title, technology, domain..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: "100%",
              padding: "0.55rem 0.8rem 0.55rem 2.3rem",
              borderRadius: "10px",
              border: "1px solid var(--border-subtle)",
              backgroundColor: "var(--bg-card)",
              color: "var(--text-primary)",
              fontSize: "0.85rem",
              outline: "none",
            }}
          />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
          <Filter size={14} style={{ color: "var(--text-muted)" }} />
          <select
            value={statusFilter}
            onChange={(e) => {
              soundManager.playClick();
              setStatusFilter(e.target.value);
            }}
            style={{
              padding: "0.55rem 0.85rem",
              borderRadius: "10px",
              border: "1px solid var(--border-subtle)",
              backgroundColor: "var(--bg-card)",
              color: "var(--text-primary)",
              fontSize: "0.82rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <option value="all">All Statuses</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="planning">Planning</option>
            <option value="on_hold">On Hold</option>
          </select>
        </div>
      </div>

      {/* Collapsible Projects List */}
      {loading ? (
        <div style={{ color: "var(--text-muted)", padding: "3rem 0", textAlign: "center", fontSize: "0.9rem" }}>
          Loading projects...
        </div>
      ) : filteredProjects.length === 0 ? (
        <div
          style={{
            backgroundColor: "var(--bg-card)",
            borderRadius: "14px",
            padding: "3.5rem 2rem",
            textAlign: "center",
            border: "1px dashed var(--border-subtle)",
          }}
        >
          <Sparkles size={36} style={{ color: "var(--text-muted)", marginBottom: "0.75rem" }} />
          <h3 style={{ fontSize: "1.1rem", fontWeight: 800, marginBottom: "0.35rem", color: "var(--text-primary)" }}>
            No projects found
          </h3>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", maxWidth: "400px", margin: "0 auto 1.25rem auto" }}>
            {searchQuery || statusFilter !== "all"
              ? "No projects match your current filters."
              : "Create your first project to start organizing deliverables."}
          </p>
          <button
            onClick={handleCreateNew}
            style={{
              backgroundColor: "var(--accent-blue)",
              color: "#00285d",
              padding: "0.55rem 1.2rem",
              borderRadius: "9px",
              fontWeight: 800,
              fontSize: "0.85rem",
              border: "none",
              cursor: "pointer",
            }}
          >
            + Create Project
          </button>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "0.85rem", alignItems: "start" }}>
          {filteredProjects.map((project) => {
            const isExpanded = expandedProjectIds.has(project.id);
            const catConfig = SKILL_CATEGORY_MAP.get(project.skillCategory);
            const catColor = catConfig?.color || "#4ae176";
            const CatIcon = catConfig?.icon || Code2;
            const statusInfo = STATUS_CONFIG[project.status] || STATUS_CONFIG["in_progress"];

            return (
              <div
                key={project.id}
                style={{
                  backgroundColor: "var(--bg-card)",
                  borderRadius: "14px",
                  border: "1px solid var(--border-subtle)",
                  overflow: "hidden",
                  transition: "border-color 0.2s ease, box-shadow 0.2s ease",
                  boxShadow: isExpanded ? "0 4px 16px rgba(0,0,0,0.25)" : "0 1px 3px rgba(0,0,0,0.15)",
                }}
              >
                {/* ── COLLAPSED ROW (Header: Clickable Anywhere) ── */}
                <div
                  onClick={() => toggleExpand(project.id)}
                  style={{
                    padding: "0.85rem 1.25rem",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "1rem",
                    cursor: "pointer",
                    userSelect: "none",
                  }}
                >
                  {/* Left Side: Title & Technology Badge */}
                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", minWidth: 0, flex: 1 }}>
                    <div style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: catColor, flexShrink: 0 }} />

                    {/* Title */}
                    <h4
                      style={{
                        fontSize: "0.95rem",
                        fontWeight: 700,
                        color: "var(--text-primary)",
                        margin: 0,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {project.title}
                    </h4>

                    {/* Technology / Domain Badge */}
                    <div
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.3rem",
                        fontSize: "0.72rem",
                        fontWeight: 700,
                        color: catColor,
                        backgroundColor: catConfig?.bgColor || "rgba(74, 225, 118, 0.12)",
                        padding: "0.2rem 0.55rem",
                        borderRadius: "6px",
                        border: `1px solid ${catColor}20`,
                        flexShrink: 0,
                      }}
                    >
                      <CatIcon size={12} />
                      <span>{catConfig?.name || project.skillCategory}</span>
                    </div>

                    {/* Main Tech Stack Badge (if available) */}
                    {project.techStack && project.techStack.length > 0 && (
                      <span
                        style={{
                          fontSize: "0.7rem",
                          fontWeight: 600,
                          backgroundColor: "var(--bg-card-high)",
                          color: "var(--text-muted)",
                          padding: "0.18rem 0.5rem",
                          borderRadius: "5px",
                          border: "1px solid var(--border-subtle)",
                          flexShrink: 0,
                        }}
                      >
                        {project.techStack[0]}
                        {project.techStack.length > 1 ? ` +${project.techStack.length - 1}` : ""}
                      </span>
                    )}
                  </div>

                  {/* Right Side: Status Badge & Chevron Icon */}
                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexShrink: 0 }}>
                    {/* Status Badge */}
                    <span
                      style={{
                        fontSize: "0.7rem",
                        fontWeight: 700,
                        color: statusInfo.color,
                        backgroundColor: statusInfo.bg,
                        padding: "0.22rem 0.6rem",
                        borderRadius: "6px",
                        border: `1px solid ${statusInfo.color}25`,
                      }}
                    >
                      {statusInfo.label}
                    </span>

                    {/* Chevron Icon (rotates 180deg when expanded) */}
                    <ChevronDown
                      size={18}
                      style={{
                        color: "var(--text-muted)",
                        transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)",
                        transition: "transform 250ms cubic-bezier(0.4, 0, 0.2, 1)",
                      }}
                    />
                  </div>
                </div>

                {/* ── EXPANDED CONTENT PANEL (Smooth 250ms Animation) ── */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateRows: isExpanded ? "1fr" : "0fr",
                    transition: "grid-template-rows 250ms cubic-bezier(0.4, 0, 0.2, 1)",
                  }}
                >
                  <div style={{ overflow: "hidden" }}>
                    <div
                      style={{
                        padding: "1.1rem 1.25rem 1.25rem 1.25rem",
                        borderTop: "1px solid var(--border-subtle)",
                        backgroundColor: "rgba(15, 23, 42, 0.25)",
                        opacity: isExpanded ? 1 : 0,
                        transform: isExpanded ? "translateY(0)" : "translateY(-6px)",
                        transition: "opacity 250ms ease, transform 250ms ease",
                        display: "flex",
                        flexDirection: "column",
                        gap: "1.15rem",
                      }}
                    >
                      {/* Project Description */}
                      <div>
                        <div style={{ fontSize: "0.68rem", fontWeight: 800, color: "var(--text-muted)", letterSpacing: "0.08em", marginBottom: "0.4rem" }}>
                          DESCRIPTION
                        </div>
                        <p style={{ fontSize: "0.88rem", color: "var(--text-secondary)", lineHeight: 1.6, margin: 0 }}>
                          {project.description || "No description specified for this project."}
                        </p>
                      </div>

                      {/* Progress Bar Section */}
                      <div>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.4rem" }}>
                          <span style={{ fontSize: "0.68rem", fontWeight: 800, color: "var(--text-muted)", letterSpacing: "0.08em" }}>
                            PROGRESS
                          </span>
                          <span style={{ fontSize: "0.75rem", fontWeight: 700, color: statusInfo.color }}>
                            {statusInfo.progress}% ({statusInfo.label})
                          </span>
                        </div>
                        <div style={{ width: "100%", height: "6px", backgroundColor: "rgba(255, 255, 255, 0.08)", borderRadius: "999px", overflow: "hidden" }}>
                          <div
                            style={{
                              width: `${statusInfo.progress}%`,
                              height: "100%",
                              backgroundColor: catColor,
                              borderRadius: "999px",
                              transition: "width 300ms ease",
                            }}
                          />
                        </div>
                      </div>

                      {/* Project Statistics & Tech Stack Tags */}
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "0.65rem" }}>
                        <div style={{ backgroundColor: "var(--bg-card-high)", padding: "0.65rem 0.85rem", borderRadius: "9px", border: "1px solid var(--border-subtle)" }}>
                          <div style={{ fontSize: "0.65rem", color: "var(--text-muted)", fontWeight: 700, display: "flex", alignItems: "center", gap: "0.3rem" }}>
                            <Cpu size={12} /> SKILL DOMAIN
                          </div>
                          <div style={{ fontSize: "0.82rem", fontWeight: 700, color: catColor, marginTop: "0.25rem" }}>
                            {catConfig?.name || project.skillCategory}
                          </div>
                        </div>

                        <div style={{ backgroundColor: "var(--bg-card-high)", padding: "0.65rem 0.85rem", borderRadius: "9px", border: "1px solid var(--border-subtle)" }}>
                          <div style={{ fontSize: "0.65rem", color: "var(--text-muted)", fontWeight: 700, display: "flex", alignItems: "center", gap: "0.3rem" }}>
                            <Activity size={12} /> TECH STACK COUNT
                          </div>
                          <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--text-primary)", marginTop: "0.25rem" }}>
                            {project.techStack ? `${project.techStack.length} Technologies` : "None Listed"}
                          </div>
                        </div>

                        <div style={{ backgroundColor: "var(--bg-card-high)", padding: "0.65rem 0.85rem", borderRadius: "9px", border: "1px solid var(--border-subtle)" }}>
                          <div style={{ fontSize: "0.65rem", color: "var(--text-muted)", fontWeight: 700, display: "flex", alignItems: "center", gap: "0.3rem" }}>
                            <Calendar size={12} /> CREATED / UPDATED
                          </div>
                          <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--text-primary)", marginTop: "0.25rem" }}>
                            {project.createdAt ? new Date(project.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Recently"}
                          </div>
                        </div>
                      </div>

                      {/* Tech Stack Pills List */}
                      {project.techStack && project.techStack.length > 0 && (
                        <div>
                          <div style={{ fontSize: "0.68rem", fontWeight: 800, color: "var(--text-muted)", letterSpacing: "0.08em", marginBottom: "0.45rem" }}>
                            TECHNOLOGIES USED
                          </div>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
                            {project.techStack.map((tech) => (
                              <span
                                key={tech}
                                style={{
                                  fontSize: "0.75rem",
                                  fontWeight: 600,
                                  backgroundColor: "rgba(99, 102, 241, 0.1)",
                                  color: "var(--accent-primary)",
                                  padding: "0.22rem 0.6rem",
                                  borderRadius: "6px",
                                  border: "1px solid rgba(99, 102, 241, 0.2)",
                                }}
                              >
                                {tech}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Footer Actions & External Links */}
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          paddingTop: "0.75rem",
                          borderTop: "1px dashed var(--border-subtle)",
                        }}
                      >
                        {/* Links */}
                        <div style={{ display: "flex", gap: "0.6rem" }}>
                          {project.repoUrl && (
                            <a
                              href={project.repoUrl}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "0.35rem",
                                fontSize: "0.78rem",
                                fontWeight: 700,
                                color: "var(--text-primary)",
                                backgroundColor: "var(--bg-card-high)",
                                padding: "0.4rem 0.75rem",
                                borderRadius: "7px",
                                border: "1px solid var(--border-subtle)",
                                textDecoration: "none",
                              }}
                            >
                              <GitBranch size={14} />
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
                                gap: "0.35rem",
                                fontSize: "0.78rem",
                                fontWeight: 700,
                                color: "#00285d",
                                backgroundColor: "var(--accent-blue)",
                                padding: "0.4rem 0.75rem",
                                borderRadius: "7px",
                                textDecoration: "none",
                              }}
                            >
                              <ExternalLink size={14} />
                              <span>Live Demo</span>
                            </a>
                          )}
                        </div>

                        {/* Action Buttons: Edit / Delete */}
                        <div style={{ display: "flex", gap: "0.5rem" }}>
                          <button
                            onClick={(e) => handleEditProject(e, project)}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "0.35rem",
                              padding: "0.4rem 0.75rem",
                              borderRadius: "7px",
                              fontSize: "0.78rem",
                              fontWeight: 700,
                              backgroundColor: "var(--bg-card-high)",
                              color: "var(--text-secondary)",
                              border: "1px solid var(--border-subtle)",
                              cursor: "pointer",
                            }}
                          >
                            <Edit2 size={13} />
                            <span>Edit</span>
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              soundManager.playClick();
                              setDeletingProjectId(project.id);
                            }}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "0.35rem",
                              padding: "0.4rem 0.75rem",
                              borderRadius: "7px",
                              fontSize: "0.78rem",
                              fontWeight: 700,
                              backgroundColor: "rgba(255, 179, 173, 0.12)",
                              color: "var(--accent-red)",
                              border: "1px solid rgba(255, 179, 173, 0.2)",
                              cursor: "pointer",
                            }}
                          >
                            <Trash2 size={13} />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modals */}
      {isModalOpen && (
        <ProjectFormModal
          isOpen={isModalOpen}
          defaultCategory={activeCategory !== "all" ? activeCategory : "frontend"}
          editingProject={editingProject}
          onClose={() => setIsModalOpen(false)}
          onSuccess={fetchProjects}
        />
      )}

      {projectToDelete && (
        <ConfirmDialog
          isOpen={!!deletingProjectId}
          title="Delete Project"
          message={`Are you sure you want to delete "${projectToDelete.title}"? This action cannot be undone.`}
          confirmLabel="Delete Project"
          onConfirm={() => handleDeleteProject(projectToDelete.id)}
          onCancel={() => setDeletingProjectId(null)}
        />
      )}
    </div>
  );
}
