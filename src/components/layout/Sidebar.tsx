"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CheckSquare,
  Calendar,
  CalendarDays,
  BarChart3,
  Target,
  Layout,
  LayoutDashboard,
  Volume2,
  VolumeX,
  Plus,
  Milestone,
} from "lucide-react";
import { useState } from "react";
import { soundManager } from "@/lib/sounds";

const navItems = [
  { name: "Today Focus", path: "/", icon: CheckSquare },
  { name: "Calendar", path: "/calendar", icon: Calendar },
  { name: "Monthly Habits", path: "/monthly-plan", icon: CalendarDays },
  { name: "Yearly Goals", path: "/yearly", icon: Milestone },
  { name: "Analytics", path: "/analytics", icon: BarChart3 },
  { name: "Visual Goals", path: "/goals", icon: Target },
  { name: "Flow Boards", path: "/boards", icon: Layout },
  { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [muted, setMuted] = useState(soundManager.isMutedState());

  const toggleSound = () => {
    const isMuted = soundManager.toggleMute();
    setMuted(isMuted);
    if (!isMuted) {
      soundManager.playClick();
    }
  };

  const triggerQuickForge = () => {
    soundManager.playWhoosh();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true }));
  };

  return (
    <aside className="sidebar">
      {/* Brand Header */}
      <div className="sidebar-logo" style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
        <img
          src="/logo.png"
          alt="Forged Brand Logo"
          style={{
            width: "42px",
            height: "42px",
            borderRadius: "10px",
            objectFit: "cover",
            border: "1px solid rgba(173, 198, 255, 0.4)",
            boxShadow: "0 0 15px rgba(77, 142, 255, 0.35)",
          }}
        />
        <div>
          <div className="sidebar-logo-text">[forged]</div>
          <div
            style={{
              fontSize: "0.65rem",
              fontWeight: 700,
              color: "var(--text-muted)",
              letterSpacing: "0.15em",
              textTransform: "uppercase",
              marginTop: "2px",
            }}
          >
            Peak Performance
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.path;
          return (
            <Link
              key={item.path}
              href={item.path}
              onClick={() => soundManager.playClick()}
              className={`nav-link ${isActive ? "active" : ""}`}
            >
              <Icon size={18} />
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>

      {/* Quick Forge & Controls Footer */}
      <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
        <button
          onClick={triggerQuickForge}
          style={{
            width: "100%",
            backgroundColor: "var(--accent-blue)",
            color: "#00285d",
            fontWeight: 700,
            fontSize: "0.85rem",
            padding: "0.75rem",
            borderRadius: "10px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "0.4rem",
            boxShadow: "0 4px 15px rgba(77, 142, 255, 0.25)",
          }}
        >
          <Plus size={18} />
          <span>Quick Forge (Cmd+K)</span>
        </button>

        <button
          onClick={toggleSound}
          className="nav-link"
          style={{ width: "100%", justifyContent: "space-between", marginTop: "0.25rem" }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            <span>Sound FX</span>
          </div>
          <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
            {muted ? "OFF" : "ON"}
          </span>
        </button>
      </div>
    </aside>
  );
}
