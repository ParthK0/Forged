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
} from "lucide-react";
import { soundManager } from "@/lib/sounds";
import { SKILL_CATEGORIES } from "@/lib/constants";
import ProjectCard from "@/components/projects/ProjectCard";
import ProjectFormModal, { ProjectRecord } from "@/components/projects/ProjectFormModal";

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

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
        fetchProjects();
      } else {
        soundManager.playError();
      }
    } catch (err) {
      soundManager.playError();
    }
  };

  // Filtered projects
  const filteredProjects = useMemo(() => {
    return projects.filter((proj) => {
      // Category filter
      if (activeCategory !== "all" && proj.skillCategory !== activeCategory) {
        return false;
      }
      // Status filter
      if (statusFilter !== "all" && proj.status !== statusFilter) {
        return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const titleMatch = proj.title.toLowerCase().includes(q);
        const descMatch = proj.description?.toLowerCase().includes(q);
        const techMatch = proj.techStack?.some((t) => t.toLowerCase().includes(q));
        return titleMatch || descMatch || techMatch;
      }
      return true;
    });
  }, [projects, activeCategory, statusFilter, searchQuery]);

  // Metric counts
  const totalCount = projects.length;
  const inProgressCount = projects.filter((p) => p.status === "in_progress").length;
  const completedCount = projects.filter((p) => p.status === "completed").length;
  const categoriesCount = new Set(projects.map((p) => p.skillCategory)).size;

  return (
    <div style={{ paddingBottom: "3rem" }}>
      {/* Top Header Bar */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.75rem" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
            <h2 style={{ fontSize: "1.75rem", fontWeight: 800, letterSpacing: "-0.03em" }}>
              Project Matrix & Portfolio
            </h2>
          </div>
          <p style={{ color: "var(--text-secondary)", marginTop: "0.2rem", fontSize: "0.9rem" }}>
            Organize, update, and showcase your builds across Frontend, Backend, Fullstack, and AI domains
          </p>
        </div>

        <button
          onClick={handleCreateNew}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            backgroundColor: "var(--accent-blue)",
            color: "#00285d",
            padding: "0.65rem 1.25rem",
            borderRadius: "10px",
            fontWeight: 800,
            fontSize: "0.9rem",
            boxShadow: "0 4px 14px rgba(77, 142, 255, 0.3)",
          }}
        >
          <Plus size={18} />
          <span>New Project</span>
        </button>
      </div>

      {/* Top Metrics Cards Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: "1rem",
          marginBottom: "2rem",
        }}
      >
        <div
          style={{
            backgroundColor: "var(--bg-card)",
            borderRadius: "14px",
            padding: "1.15rem 1.25rem",
            border: "1px solid var(--border-subtle)",
            display: "flex",
            alignItems: "center",
            gap: "1rem",
          }}
        >
          <div
            style={{
              padding: "0.75rem",
              backgroundColor: "rgba(99, 102, 241, 0.12)",
              borderRadius: "12px",
              color: "var(--accent-primary)",
            }}
          >
            <FolderKanban size={22} />
          </div>
          <div>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", fontWeight: 700, letterSpacing: "0.08em" }}>
              TOTAL PROJECTS
            </div>
            <div style={{ fontSize: "1.4rem", fontWeight: 800, marginTop: "0.1rem" }}>{totalCount}</div>
          </div>
        </div>

        <div
          style={{
            backgroundColor: "var(--bg-card)",
            borderRadius: "14px",
            padding: "1.15rem 1.25rem",
            border: "1px solid var(--border-subtle)",
            display: "flex",
            alignItems: "center",
            gap: "1rem",
          }}
        >
          <div
            style={{
              padding: "0.75rem",
              backgroundColor: "rgba(77, 142, 255, 0.12)",
              borderRadius: "12px",
              color: "var(--accent-blue)",
            }}
          >
            <Clock size={22} />
          </div>
          <div>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", fontWeight: 700, letterSpacing: "0.08em" }}>
              IN PROGRESS
            </div>
            <div style={{ fontSize: "1.4rem", fontWeight: 800, marginTop: "0.1rem" }}>{inProgressCount}</div>
          </div>
        </div>

        <div
          style={{
            backgroundColor: "var(--bg-card)",
            borderRadius: "14px",
            padding: "1.15rem 1.25rem",
            border: "1px solid var(--border-subtle)",
            display: "flex",
            alignItems: "center",
            gap: "1rem",
          }}
        >
          <div
            style={{
              padding: "0.75rem",
              backgroundColor: "rgba(74, 225, 118, 0.12)",
              borderRadius: "12px",
              color: "var(--accent-green)",
            }}
          >
            <CheckCircle2 size={22} />
          </div>
          <div>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", fontWeight: 700, letterSpacing: "0.08em" }}>
              SHIPPED / COMPLETED
            </div>
            <div style={{ fontSize: "1.4rem", fontWeight: 800, marginTop: "0.1rem" }}>{completedCount}</div>
          </div>
        </div>

        <div
          style={{
            backgroundColor: "var(--bg-card)",
            borderRadius: "14px",
            padding: "1.15rem 1.25rem",
            border: "1px solid var(--border-subtle)",
            display: "flex",
            alignItems: "center",
            gap: "1rem",
          }}
        >
          <div
            style={{
              padding: "0.75rem",
              backgroundColor: "rgba(139, 92, 246, 0.12)",
              borderRadius: "12px",
              color: "var(--area-career)",
            }}
          >
            <Layers size={22} />
          </div>
          <div>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", fontWeight: 700, letterSpacing: "0.08em" }}>
              ACTIVE SKILL DOMAINS
            </div>
            <div style={{ fontSize: "1.4rem", fontWeight: 800, marginTop: "0.1rem" }}>{categoriesCount}</div>
          </div>
        </div>
      </div>

      {/* Skill Category Filtering Tabs */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0.5rem",
          marginBottom: "1.25rem",
          overflowX: "auto",
          paddingBottom: "0.25rem",
        }}
      >
        <button
          onClick={() => {
            soundManager.playClick();
            setActiveCategory("all");
          }}
          style={{
            padding: "0.55rem 1rem",
            borderRadius: "10px",
            fontSize: "0.85rem",
            fontWeight: 700,
            backgroundColor: activeCategory === "all" ? "var(--accent-blue)" : "var(--bg-card)",
            color: activeCategory === "all" ? "#00285d" : "var(--text-secondary)",
            border: activeCategory === "all" ? "none" : "1px solid var(--border-subtle)",
            display: "flex",
            alignItems: "center",
            gap: "0.4rem",
            whiteSpace: "nowrap",
          }}
        >
          <Code2 size={16} />
          <span>All Skills ({totalCount})</span>
        </button>

        {SKILL_CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const count = projects.filter((p) => p.skillCategory === cat.id).length;
          const isSelected = activeCategory === cat.id;

          return (
            <button
              key={cat.id}
              onClick={() => {
                soundManager.playClick();
                setActiveCategory(cat.id);
              }}
              style={{
                padding: "0.55rem 1rem",
                borderRadius: "10px",
                fontSize: "0.85rem",
                fontWeight: 700,
                backgroundColor: isSelected ? cat.bgColor : "var(--bg-card)",
                color: isSelected ? cat.color : "var(--text-secondary)",
                border: isSelected ? `2px solid ${cat.color}` : "1px solid var(--border-subtle)",
                display: "flex",
                alignItems: "center",
                gap: "0.45rem",
                whiteSpace: "nowrap",
                transition: "all 0.15s ease",
              }}
            >
              <Icon size={16} style={{ color: isSelected ? cat.color : "var(--text-muted)" }} />
              <span>{cat.name}</span>
              <span
                style={{
                  fontSize: "0.72rem",
                  padding: "0.15rem 0.45rem",
                  borderRadius: "6px",
                  backgroundColor: isSelected ? cat.color + "30" : "var(--bg-card-high)",
                  color: isSelected ? cat.color : "var(--text-muted)",
                  fontWeight: 800,
                }}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Filter Bar */}
      <div
        style={{
          display: "flex",
          gap: "1rem",
          marginBottom: "1.75rem",
          alignItems: "center",
        }}
      >
        <div style={{ flex: 1, position: "relative" }}>
          <Search
            size={16}
            style={{
              position: "absolute",
              left: "0.85rem",
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--text-muted)",
            }}
          />
          <input
            type="text"
            placeholder="Search projects by title, tech stack (e.g. React, Python), or keywords..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: "100%",
              padding: "0.65rem 0.85rem 0.65rem 2.5rem",
              borderRadius: "10px",
              border: "1px solid var(--border-subtle)",
              backgroundColor: "var(--bg-card)",
              color: "var(--text-primary)",
              fontSize: "0.88rem",
            }}
          />
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Filter size={16} style={{ color: "var(--text-muted)" }} />
          <select
            value={statusFilter}
            onChange={(e) => {
              soundManager.playClick();
              setStatusFilter(e.target.value);
            }}
            style={{
              padding: "0.65rem 1rem",
              borderRadius: "10px",
              border: "1px solid var(--border-subtle)",
              backgroundColor: "var(--bg-card)",
              color: "var(--text-primary)",
              fontSize: "0.85rem",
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

      {/* Main Content Grid */}
      {loading ? (
        <div style={{ color: "var(--text-muted)", padding: "3rem 0", textAlign: "center" }}>
          Loading project portfolio...
        </div>
      ) : filteredProjects.length === 0 ? (
        <div
          style={{
            backgroundColor: "var(--bg-card)",
            borderRadius: "16px",
            padding: "3.5rem 2rem",
            textAlign: "center",
            border: "1px dashed var(--border-subtle)",
          }}
        >
          <Sparkles size={40} style={{ color: "var(--text-muted)", marginBottom: "1rem" }} />
          <h3 style={{ fontSize: "1.2rem", fontWeight: 800, marginBottom: "0.35rem" }}>
            No projects found in this domain
          </h3>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.88rem", maxWidth: "420px", margin: "0 auto 1.5rem auto" }}>
            {searchQuery || statusFilter !== "all"
              ? "No projects match your current search or status filter criteria."
              : `You haven't added any projects to ${activeCategory === "all" ? "your portfolio" : activeCategory} yet.`}
          </p>
          <button
            onClick={handleCreateNew}
            style={{
              backgroundColor: "var(--accent-blue)",
              color: "#00285d",
              padding: "0.65rem 1.4rem",
              borderRadius: "10px",
              fontWeight: 800,
              fontSize: "0.88rem",
            }}
          >
            + Forge First Project
          </button>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "1.25rem" }}>
          {filteredProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onEdit={handleEditProject}
              onDelete={handleDeleteProject}
            />
          ))}
        </div>
      )}

      {/* Creation / Edit Modal */}
      {isModalOpen && (
        <ProjectFormModal
          isOpen={isModalOpen}
          defaultCategory={activeCategory !== "all" ? activeCategory : "frontend"}
          editingProject={editingProject}
          onClose={() => setIsModalOpen(false)}
          onSuccess={fetchProjects}
        />
      )}
    </div>
  );
}
