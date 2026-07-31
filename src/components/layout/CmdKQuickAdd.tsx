"use client";

import { useEffect, useState } from "react";
import { Search, Plus, X } from "lucide-react";
import { soundManager } from "@/lib/sounds";
import { useForgedData } from "@/context/ForgedDataContext";

export default function CmdKQuickAdd() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { refreshData } = useForgedData();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        soundManager.playWhoosh();
        setIsOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  if (!isOpen) return null;

  const handleQuickCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setSubmitting(true);
    soundManager.playClick();
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: query.trim(),
          lifeArea: "coding",
          type: "task",
          dueDate: new Date().toISOString().split("T")[0],
        }),
      });

      if (res.ok) {
        setQuery("");
        setIsOpen(false);
        soundManager.playCompletion();
        refreshData();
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
        backgroundColor: "rgba(0,0,0,0.75)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        paddingTop: "15vh",
        zIndex: 200,
      }}
    >
      <div
        style={{
          backgroundColor: "var(--bg-secondary)",
          border: "1px solid var(--border-color)",
          borderRadius: "12px",
          width: "100%",
          maxWidth: "540px",
          padding: "1rem",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.7)",
        }}
      >
        <form onSubmit={handleQuickCreate} style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <Search size={20} style={{ color: "var(--text-secondary)" }} />
          <input
            type="text"
            autoFocus
            placeholder="Type quick task name and press Enter... (Cmd+K)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{
              flex: 1,
              backgroundColor: "transparent",
              border: "none",
              outline: "none",
              color: "var(--text-primary)",
              fontSize: "1.05rem",
            }}
          />
          <button type="button" onClick={() => setIsOpen(false)} style={{ color: "var(--text-secondary)" }}>
            <X size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}
