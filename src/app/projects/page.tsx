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
  X,
  ExternalLink,
  GitBranch,
  Edit2,
  Trash2,
  Calendar,
  ChevronRight,
} from "lucide-react";
import { soundManager } from "@/lib/sounds";
import { SKILL_CATEGORIES, SKILL_CATEGORY_MAP } from "@/lib/constants";
import ProjectFormModal, { ProjectRecord } from "@/components/projects/ProjectFormModal";
import ConfirmDialog from "@/components/ConfirmDialog";

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  in_progress: { label: "In Progress", color: "#4d8eff", bg: "rgba(77, 142, 255, 0.15)" },
  completed: { label: "Completed", color: "#4ae176", bg: "rgba(74, 225, 118, 0.15)" },
  planning: { label: "Planning", color: "#f59e0b", bg: "rgba(245, 158, 11, 0.15)" },
  on_hold: { label: "On Hold", color: "#9ca3af", bg: "rgba(156, 163, 175, 0.15)" },
};

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedProject, setSelectedProject] = useState<ProjectRecord | null>(null);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);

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

  useEffect(() => { fetchProjects(); }, []);

  // After fetch/delete, re-sync selectedProject
  useEffect(() => {
    if (selectedProject) {
      const updated = projects.find((p) => p.id === selectedProject.id);
      if (updated) setSelectedProject(updated);
      else setSelectedProject(null);
    }
  }, [projects]);

  const handleCreateNew = () => {
    soundManager.playWhoosh();
    setEditingProject(null);
    setIsModalOpen(true);
  };

  const handleEditProject = (project: ProjectRecord) => {
    soundManager.playWhoosh();
    setEditingProject(project);
    setIsModalOpen(true);
  };

  const handleDeleteProject = async (id: string) => {
    try {
      const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
      if (res.ok) {
        soundManager.playCompletion();
        setSelectedProject(null);
        setShowConfirmDelete(false);
        fetchProjects();
      } else {
        soundManager.playError();
      }
    } catch { soundManager.playError(); }
  };

  const handleSelectProject = (project: ProjectRecord) => {
    soundManager.playClick();
    if (selectedProject?.id === project.id) {
      setSelectedProject(null);
    } else {
      setSelectedProject(project);
    }
  };

  const filteredProjects = useMemo(() => {
    return projects.filter((proj) => {
      if (activeCategory !== "all" && proj.skillCategory !== activeCategory) return false;
      if (statusFilter !== "all" && proj.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return proj.title.toLowerCase().includes(q) || proj.description?.toLowerCase().includes(q) || proj.techStack?.some((t) => t.toLowerCase().includes(q));
      }
      return true;
    });
  }, [projects, activeCategory, statusFilter, searchQuery]);

  const totalCount = projects.length;
  const inProgressCount = projects.filter((p) => p.status === "in_progress").length;
  const completedCount = projects.filter((p) => p.status === "completed").length;
  const categoriesCount = new Set(projects.map((p) => p.skillCategory)).size;

  const isDetailOpen = !!selectedProject;

  return (
    <div style={{ paddingBottom: "3rem" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.75rem" }}>
        <div>
          <h2 style={{ fontSize: "1.75rem", fontWeight: 800, letterSpacing: "-0.03em" }}>Project Matrix & Portfolio</h2>
          <p style={{ color: "var(--text-secondary)", marginTop: "0.2rem", fontSize: "0.9rem" }}>
            Organize, update, and showcase your builds across skill domains
          </p>
        </div>
        <button onClick={handleCreateNew} style={{ display: "flex", alignItems: "center", gap: "0.5rem", backgroundColor: "var(--accent-blue)", color: "#00285d", padding: "0.65rem 1.25rem", borderRadius: "10px", fontWeight: 800, fontSize: "0.9rem", boxShadow: "0 4px 14px rgba(77, 142, 255, 0.3)" }}>
          <Plus size={18} /><span>New Project</span>
        </button>
      </div>

      {/* Metrics */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "1rem", marginBottom: "1.5rem" }}>
        {[
          { label: "TOTAL PROJECTS", value: totalCount, icon: <FolderKanban size={20} />, bg: "rgba(99,102,241,0.12)", color: "var(--accent-primary)" },
          { label: "IN PROGRESS", value: inProgressCount, icon: <Clock size={20} />, bg: "rgba(77,142,255,0.12)", color: "var(--accent-blue)" },
          { label: "SHIPPED", value: completedCount, icon: <CheckCircle2 size={20} />, bg: "rgba(74,225,118,0.12)", color: "var(--accent-green)" },
          { label: "SKILL DOMAINS", value: categoriesCount, icon: <Layers size={20} />, bg: "rgba(139,92,246,0.12)", color: "#8b5cf6" },
        ].map((m) => (
          <div key={m.label} style={{ backgroundColor: "var(--bg-card)", borderRadius: "14px", padding: "1rem 1.15rem", border: "1px solid var(--border-subtle)", display: "flex", alignItems: "center", gap: "0.85rem" }}>
            <div style={{ padding: "0.6rem", backgroundColor: m.bg, borderRadius: "10px", color: m.color }}>{m.icon}</div>
            <div>
              <div style={{ fontSize: "0.68rem", color: "var(--text-muted)", fontWeight: 700, letterSpacing: "0.08em" }}>{m.label}</div>
              <div style={{ fontSize: "1.3rem", fontWeight: 800, marginTop: "0.05rem" }}>{m.value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Skill Tabs */}
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1rem", overflowX: "auto", paddingBottom: "0.2rem" }}>
        <button onClick={() => { soundManager.playClick(); setActiveCategory("all"); setSelectedProject(null); }} style={{ padding: "0.5rem 0.85rem", borderRadius: "10px", fontSize: "0.82rem", fontWeight: 700, backgroundColor: activeCategory === "all" ? "var(--accent-blue)" : "var(--bg-card)", color: activeCategory === "all" ? "#00285d" : "var(--text-secondary)", border: activeCategory === "all" ? "none" : "1px solid var(--border-subtle)", display: "flex", alignItems: "center", gap: "0.4rem", whiteSpace: "nowrap" }}>
          <Code2 size={15} /><span>All ({totalCount})</span>
        </button>
        {SKILL_CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const count = projects.filter((p) => p.skillCategory === cat.id).length;
          const sel = activeCategory === cat.id;
          return (
            <button key={cat.id} onClick={() => { soundManager.playClick(); setActiveCategory(cat.id); setSelectedProject(null); }} style={{ padding: "0.5rem 0.85rem", borderRadius: "10px", fontSize: "0.82rem", fontWeight: 700, backgroundColor: sel ? cat.bgColor : "var(--bg-card)", color: sel ? cat.color : "var(--text-secondary)", border: sel ? `2px solid ${cat.color}` : "1px solid var(--border-subtle)", display: "flex", alignItems: "center", gap: "0.4rem", whiteSpace: "nowrap", transition: "all 0.15s ease" }}>
              <Icon size={15} /><span>{cat.name}</span>
              <span style={{ fontSize: "0.7rem", padding: "0.1rem 0.4rem", borderRadius: "6px", backgroundColor: sel ? cat.color + "30" : "var(--bg-card-high)", color: sel ? cat.color : "var(--text-muted)", fontWeight: 800 }}>{count}</span>
            </button>
          );
        })}
      </div>

      {/* Search & Filter */}
      <div style={{ display: "flex", gap: "0.75rem", marginBottom: "1.25rem", alignItems: "center" }}>
        <div style={{ flex: 1, position: "relative" }}>
          <Search size={15} style={{ position: "absolute", left: "0.8rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
          <input type="text" placeholder="Search projects..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} style={{ width: "100%", padding: "0.6rem 0.8rem 0.6rem 2.3rem", borderRadius: "10px", border: "1px solid var(--border-subtle)", backgroundColor: "var(--bg-card)", color: "var(--text-primary)", fontSize: "0.85rem" }} />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
          <Filter size={14} style={{ color: "var(--text-muted)" }} />
          <select value={statusFilter} onChange={(e) => { soundManager.playClick(); setStatusFilter(e.target.value); }} style={{ padding: "0.6rem 0.85rem", borderRadius: "10px", border: "1px solid var(--border-subtle)", backgroundColor: "var(--bg-card)", color: "var(--text-primary)", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer" }}>
            <option value="all">All Statuses</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="planning">Planning</option>
            <option value="on_hold">On Hold</option>
          </select>
        </div>
      </div>

      {/* Master-Detail Layout */}
      {loading ? (
        <div style={{ color: "var(--text-muted)", padding: "3rem 0", textAlign: "center" }}>Loading project portfolio...</div>
      ) : filteredProjects.length === 0 ? (
        <div style={{ backgroundColor: "var(--bg-card)", borderRadius: "16px", padding: "3.5rem 2rem", textAlign: "center", border: "1px dashed var(--border-subtle)" }}>
          <Sparkles size={40} style={{ color: "var(--text-muted)", marginBottom: "1rem" }} />
          <h3 style={{ fontSize: "1.2rem", fontWeight: 800, marginBottom: "0.35rem" }}>No projects found</h3>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.88rem", maxWidth: "420px", margin: "0 auto 1.5rem auto" }}>
            {searchQuery || statusFilter !== "all" ? "No projects match your filters." : "Start by forging your first project."}
          </p>
          <button onClick={handleCreateNew} style={{ backgroundColor: "var(--accent-blue)", color: "#00285d", padding: "0.65rem 1.4rem", borderRadius: "10px", fontWeight: 800, fontSize: "0.88rem" }}>+ Forge First Project</button>
        </div>
      ) : (
        <div style={{ display: "flex", gap: "0", overflow: "hidden", borderRadius: "16px", border: isDetailOpen ? "1px solid var(--border-subtle)" : "none", backgroundColor: isDetailOpen ? "var(--bg-card)" : "transparent", minHeight: "420px" }}>

          {/* Left: Project Tile Bars / Collapsed Sidebar */}
          <div style={{
            width: isDetailOpen ? "320px" : "100%",
            minWidth: isDetailOpen ? "320px" : "unset",
            transition: "width 0.38s cubic-bezier(0.4, 0, 0.2, 1), min-width 0.38s cubic-bezier(0.4, 0, 0.2, 1)",
            borderRight: isDetailOpen ? "1px solid var(--border-subtle)" : "none",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            backgroundColor: isDetailOpen ? "var(--bg-card)" : "transparent",
          }}>
            {/* List Header (only shown in sidebar mode) */}
            {isDetailOpen && (
              <div style={{ padding: "1rem 1.25rem", borderBottom: "1px solid var(--border-subtle)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "0.7rem", fontWeight: 800, color: "var(--text-muted)", letterSpacing: "0.1em", textTransform: "uppercase" }}>PROJECTS</span>
                <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "var(--text-muted)", backgroundColor: "var(--bg-card-high)", padding: "0.15rem 0.5rem", borderRadius: "6px" }}>{filteredProjects.length}</span>
              </div>
            )}

            {/* Project Items */}
            <div style={{
              flex: 1,
              overflowY: "auto",
              overflowX: "hidden",
              padding: isDetailOpen ? "0" : "0.25rem 0",
              display: isDetailOpen ? "block" : "grid",
              gridTemplateColumns: isDetailOpen ? "unset" : "repeat(auto-fill, minmax(340px, 1fr))",
              gap: isDetailOpen ? "0" : "0.85rem",
            }}>
              {filteredProjects.map((proj) => {
                const catConfig = SKILL_CATEGORY_MAP.get(proj.skillCategory);
                const CatIcon = catConfig?.icon || Code2;
                const catColor = catConfig?.color || "#4ae176";
                const statusInfo = STATUS_CONFIG[proj.status] || STATUS_CONFIG["in_progress"];
                const isActive = selectedProject?.id === proj.id;

                /* ── SIDEBAR ROW (when detail panel is open) ── */
                if (isDetailOpen) {
                  return (
                    <div
                      key={proj.id}
                      onClick={() => handleSelectProject(proj)}
                      style={{
                        padding: "0.85rem 1rem 0.85rem 0",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "0.7rem",
                        borderBottom: "1px solid var(--border-subtle)",
                        backgroundColor: isActive ? "rgba(99, 102, 241, 0.08)" : "transparent",
                        borderLeft: isActive ? `3px solid var(--accent-primary)` : `3px solid transparent`,
                        paddingLeft: isActive ? "0.85rem" : "1.1rem",
                        transition: "all 0.2s ease",
                      }}
                    >
                      <div style={{ width: "7px", height: "7px", borderRadius: "50%", backgroundColor: catColor, flexShrink: 0 }} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: "0.86rem", fontWeight: isActive ? 800 : 600, color: isActive ? "var(--text-primary)" : "var(--text-secondary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {proj.title}
                        </div>
                        <div style={{ fontSize: "0.67rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>{catConfig?.name}</div>
                      </div>
                      <ChevronRight size={14} style={{ color: isActive ? "var(--accent-primary)" : "var(--text-muted)", opacity: isActive ? 1 : 0.4, flexShrink: 0, transform: isActive ? "translateX(1px)" : "none", transition: "all 0.2s ease" }} />
                    </div>
                  );
                }

                /* ── FULL TILE BAR (when no detail is open) ── */
                return (
                  <div
                    key={proj.id}
                    onClick={() => handleSelectProject(proj)}
                    style={{
                      position: "relative",
                      backgroundColor: "var(--bg-card)",
                      borderRadius: "14px",
                      border: `1px solid var(--border-subtle)`,
                      cursor: "pointer",
                      overflow: "hidden",
                      transition: "all 0.22s ease",
                      boxShadow: "0 2px 10px -4px rgba(0,0,0,0.3)",
                    }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.transform = "translateY(-2px)"; (e.currentTarget as HTMLElement).style.boxShadow = `0 8px 24px -8px ${catColor}40`; (e.currentTarget as HTMLElement).style.borderColor = catColor + "50"; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.transform = ""; (e.currentTarget as HTMLElement).style.boxShadow = "0 2px 10px -4px rgba(0,0,0,0.3)"; (e.currentTarget as HTMLElement).style.borderColor = ""; }}
                  >
                    {/* Left accent bar */}
                    <div style={{ position: "absolute", top: 0, left: 0, width: "4px", height: "100%", backgroundColor: catColor, borderRadius: "14px 0 0 14px" }} />

                    <div style={{ padding: "1.15rem 1.25rem 1.15rem 1.5rem" }}>
                      {/* Top row: category + status */}
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.65rem" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", fontSize: "0.72rem", fontWeight: 700, color: catColor, backgroundColor: catConfig?.bgColor, padding: "0.25rem 0.6rem", borderRadius: "7px", border: `1px solid ${catColor}25` }}>
                          <CatIcon size={13} /><span>{catConfig?.name || proj.skillCategory}</span>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                          <span style={{ fontSize: "0.7rem", fontWeight: 700, color: statusInfo.color, backgroundColor: statusInfo.bg, padding: "0.2rem 0.55rem", borderRadius: "6px", border: `1px solid ${statusInfo.color}25` }}>
                            {statusInfo.label}
                          </span>
                          <ChevronRight size={15} style={{ color: "var(--text-muted)", opacity: 0.5 }} />
                        </div>
                      </div>

                      {/* Title */}
                      <h4 style={{ fontSize: "1.05rem", fontWeight: 800, letterSpacing: "-0.01em", color: "var(--text-primary)", marginBottom: "0.45rem", lineHeight: 1.3 }}>
                        {proj.title}
                      </h4>

                      {/* Tech stack chips (first 4 only) */}
                      {proj.techStack && proj.techStack.length > 0 && (
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem" }}>
                          {proj.techStack.slice(0, 4).map((tech) => (
                            <span key={tech} style={{ fontSize: "0.7rem", fontWeight: 600, backgroundColor: "var(--bg-card-high)", color: "var(--text-muted)", padding: "0.18rem 0.5rem", borderRadius: "5px", border: "1px solid var(--border-subtle)" }}>{tech}</span>
                          ))}
                          {proj.techStack.length > 4 && (
                            <span style={{ fontSize: "0.7rem", fontWeight: 600, color: "var(--text-muted)" }}>+{proj.techStack.length - 4} more</span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Detail Panel (squeezes out from selection) */}
          <div style={{
            flex: isDetailOpen ? 1 : 0,
            width: isDetailOpen ? "auto" : "0px",
            opacity: isDetailOpen ? 1 : 0,
            transition: "flex 0.35s cubic-bezier(0.4, 0, 0.2, 1), width 0.35s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.25s ease 0.1s",
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
          }}>
            {selectedProject && (() => {
              const proj = selectedProject;
              const catConfig = SKILL_CATEGORY_MAP.get(proj.skillCategory);
              const CatIcon = catConfig?.icon || Code2;
              const catColor = catConfig?.color || "#4ae176";
              const statusInfo = STATUS_CONFIG[proj.status] || STATUS_CONFIG["in_progress"];

              return (
                <div style={{ display: "flex", flexDirection: "column", height: "100%", minWidth: "400px" }}>
                  {/* Detail Header */}
                  <div style={{ padding: "1.25rem 1.5rem", borderBottom: "1px solid var(--border-subtle)", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.5rem" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", fontSize: "0.72rem", fontWeight: 700, color: catColor, backgroundColor: catConfig?.bgColor, padding: "0.25rem 0.55rem", borderRadius: "7px", border: `1px solid ${catColor}25` }}>
                          <CatIcon size={13} /><span>{catConfig?.name || proj.skillCategory}</span>
                        </div>
                        <span style={{ fontSize: "0.7rem", fontWeight: 700, color: statusInfo.color, backgroundColor: statusInfo.bg, padding: "0.2rem 0.5rem", borderRadius: "6px" }}>
                          {statusInfo.label}
                        </span>
                      </div>
                      <h3 style={{ fontSize: "1.35rem", fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1.25 }}>{proj.title}</h3>
                    </div>
                    <button onClick={() => { soundManager.playClick(); setSelectedProject(null); }} style={{ padding: "0.35rem", borderRadius: "8px", color: "var(--text-muted)", backgroundColor: "var(--bg-card-high)", border: "1px solid var(--border-subtle)", flexShrink: 0, marginLeft: "0.75rem" }}>
                      <X size={16} />
                    </button>
                  </div>

                  {/* Detail Body (scrollable) */}
                  <div style={{ flex: 1, overflowY: "auto", padding: "1.25rem 1.5rem", display: "flex", flexDirection: "column", gap: "1.5rem" }}>

                    {/* Description */}
                    {proj.description && (
                      <div>
                        <div style={{ fontSize: "0.7rem", fontWeight: 800, color: "var(--text-muted)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.5rem" }}>DESCRIPTION</div>
                        <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)", lineHeight: 1.6 }}>{proj.description}</p>
                      </div>
                    )}

                    {/* Tech Stack */}
                    {proj.techStack && proj.techStack.length > 0 && (
                      <div>
                        <div style={{ fontSize: "0.7rem", fontWeight: 800, color: "var(--text-muted)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.5rem" }}>TECH STACK</div>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
                          {proj.techStack.map((tech) => (
                            <span key={tech} style={{ fontSize: "0.78rem", fontWeight: 600, backgroundColor: "rgba(99, 102, 241, 0.12)", color: "var(--accent-primary)", padding: "0.3rem 0.65rem", borderRadius: "7px", border: "1px solid rgba(99, 102, 241, 0.25)" }}>{tech}</span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Links */}
                    {(proj.repoUrl || proj.liveUrl) && (
                      <div>
                        <div style={{ fontSize: "0.7rem", fontWeight: 800, color: "var(--text-muted)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.5rem" }}>LINKS</div>
                        <div style={{ display: "flex", gap: "0.65rem" }}>
                          {proj.repoUrl && (
                            <a href={proj.repoUrl} target="_blank" rel="noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", fontSize: "0.82rem", fontWeight: 700, color: "var(--text-primary)", backgroundColor: "var(--bg-card-high)", padding: "0.5rem 0.9rem", borderRadius: "8px", border: "1px solid var(--border-color)", textDecoration: "none" }}>
                              <GitBranch size={15} /><span>Repository</span>
                            </a>
                          )}
                          {proj.liveUrl && (
                            <a href={proj.liveUrl} target="_blank" rel="noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", fontSize: "0.82rem", fontWeight: 700, color: "#00285d", backgroundColor: "var(--accent-blue)", padding: "0.5rem 0.9rem", borderRadius: "8px", textDecoration: "none" }}>
                              <ExternalLink size={15} /><span>Live Demo</span>
                            </a>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Metadata */}
                    <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: "0.35rem" }}>
                      <Calendar size={13} />
                      <span>Added {proj.createdAt ? new Date(proj.createdAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "Recently"}</span>
                    </div>
                  </div>

                  {/* Detail Footer Actions */}
                  <div style={{ padding: "1rem 1.5rem", borderTop: "1px solid var(--border-subtle)", display: "flex", justifyContent: "flex-end", gap: "0.6rem" }}>
                    <button onClick={() => handleEditProject(proj)} style={{ display: "flex", alignItems: "center", gap: "0.35rem", padding: "0.5rem 1rem", borderRadius: "8px", fontSize: "0.82rem", fontWeight: 700, backgroundColor: "var(--bg-card-high)", color: "var(--text-secondary)", border: "1px solid var(--border-color)" }}>
                      <Edit2 size={14} /><span>Edit</span>
                    </button>
                    <button onClick={() => { soundManager.playClick(); setShowConfirmDelete(true); }} style={{ display: "flex", alignItems: "center", gap: "0.35rem", padding: "0.5rem 1rem", borderRadius: "8px", fontSize: "0.82rem", fontWeight: 700, backgroundColor: "rgba(255, 179, 173, 0.12)", color: "var(--accent-red)", border: "1px solid rgba(255, 179, 173, 0.25)" }}>
                      <Trash2 size={14} /><span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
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

      {selectedProject && (
        <ConfirmDialog
          isOpen={showConfirmDelete}
          title="Delete Project"
          message={`Are you sure you want to delete "${selectedProject.title}"? This action cannot be undone.`}
          confirmLabel="Delete Project"
          onConfirm={() => handleDeleteProject(selectedProject.id)}
          onCancel={() => setShowConfirmDelete(false)}
        />
      )}
    </div>
  );
}
