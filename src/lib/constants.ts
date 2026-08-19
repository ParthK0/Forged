import {
  Code,
  Dumbbell,
  BookOpen,
  DollarSign,
  Users,
  Heart,
  Briefcase,
  Sparkles,
  LucideIcon,
  Layout,
  Server,
  Layers,
  Cpu,
  Bot,
} from "lucide-react";

export interface LifeAreaConfig {
  id: string;
  name: string;
  color: string;
  bgColor: string;
  glowClass: string;
  icon: LucideIcon;
}

export const LIFE_AREAS: LifeAreaConfig[] = [
  {
    id: "coding",
    name: "Coding & Engineering",
    color: "var(--area-coding, #4ae176)",
    bgColor: "rgba(74, 225, 118, 0.15)",
    glowClass: "task-glow-coding",
    icon: Code,
  },
  {
    id: "fitness",
    name: "Fitness & Training",
    color: "var(--area-fitness, #ffb3ad)",
    bgColor: "rgba(255, 179, 173, 0.15)",
    glowClass: "task-glow-gym",
    icon: Dumbbell,
  },
  {
    id: "learning",
    name: "Academics & Study",
    color: "var(--area-learning, #4d8eff)",
    bgColor: "rgba(77, 142, 255, 0.15)",
    glowClass: "task-glow-study",
    icon: BookOpen,
  },
  {
    id: "career",
    name: "Career & Projects",
    color: "var(--area-career, #8b5cf6)",
    bgColor: "rgba(139, 92, 246, 0.15)",
    glowClass: "task-glow-career",
    icon: Briefcase,
  },
  {
    id: "finance",
    name: "Finance & Wealth",
    color: "var(--area-finance, #10b981)",
    bgColor: "rgba(16, 185, 129, 0.15)",
    glowClass: "task-glow-coding",
    icon: DollarSign,
  },
  {
    id: "social",
    name: "Social & Networking",
    color: "var(--area-social, #ec4899)",
    bgColor: "rgba(236, 72, 153, 0.15)",
    glowClass: "task-glow-gym",
    icon: Users,
  },
  {
    id: "health",
    name: "Health & Mindset",
    color: "var(--area-health, #14b8a6)",
    bgColor: "rgba(20, 184, 166, 0.15)",
    glowClass: "task-glow-study",
    icon: Heart,
  },
  {
    id: "creative",
    name: "Creative & Hobbies",
    color: "var(--area-creative, #f59e0b)",
    bgColor: "rgba(245, 158, 11, 0.15)",
    glowClass: "task-glow-career",
    icon: Sparkles,
  },
];

export const LIFE_AREA_MAP = new Map<string, LifeAreaConfig>(
  LIFE_AREAS.map((a) => [a.id, a])
);

export const AREA_COLOR_MAP: Record<string, string> = {
  coding: "#4ae176",
  fitness: "#ffb3ad",
  learning: "#4d8eff",
  career: "#8b5cf6",
  finance: "#10b981",
  social: "#ec4899",
  health: "#14b8a6",
  creative: "#f59e0b",
};

export interface SkillCategoryConfig {
  id: string;
  name: string;
  color: string;
  bgColor: string;
  icon: LucideIcon;
}

export const SKILL_CATEGORIES: SkillCategoryConfig[] = [
  {
    id: "frontend",
    name: "Frontend",
    color: "#4d8eff",
    bgColor: "rgba(77, 142, 255, 0.15)",
    icon: Layout,
  },
  {
    id: "backend",
    name: "Backend",
    color: "#4ae176",
    bgColor: "rgba(74, 225, 118, 0.15)",
    icon: Server,
  },
  {
    id: "fullstack",
    name: "Full Stack",
    color: "#8b5cf6",
    bgColor: "rgba(139, 92, 246, 0.15)",
    icon: Layers,
  },
  {
    id: "ai_fullstack",
    name: "AI Fullstack",
    color: "#ec4899",
    bgColor: "rgba(236, 72, 153, 0.15)",
    icon: Cpu,
  },
  {
    id: "ai",
    name: "AI & ML",
    color: "#f59e0b",
    bgColor: "rgba(245, 158, 11, 0.15)",
    icon: Bot,
  },
];

export const SKILL_CATEGORY_MAP = new Map<string, SkillCategoryConfig>(
  SKILL_CATEGORIES.map((s) => [s.id, s])
);

