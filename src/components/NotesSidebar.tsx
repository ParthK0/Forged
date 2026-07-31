"use client";

import { useEffect, useState } from "react";
import { FileText, X, Save, Check, Loader2 } from "lucide-react";
import { soundManager } from "@/lib/sounds";

interface NotesSidebarProps {
  isOpen: boolean;
  scopeType: "monthly" | "yearly";
  scopeKey: string;
  title: string;
  subtitle?: string;
  onClose: () => void;
}

export default function NotesSidebar({
  isOpen,
  scopeType,
  scopeKey,
  title,
  subtitle,
  onClose,
}: NotesSidebarProps) {
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    let active = true;
    setLoading(true);
    setSavedSuccess(false);

    fetch(`/api/notes?type=${scopeType}&key=${encodeURIComponent(scopeKey)}`)
      .then((res) => res.json())
      .then((data) => {
        if (active && data.content !== undefined) {
          setContent(data.content);
        }
      })
      .catch((err) => console.error("Load notes error:", err))
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, scopeType, scopeKey]);

  if (!isOpen) return null;

  const handleSave = async () => {
    setSaving(true);
    soundManager.playClick();
    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: scopeType, key: scopeKey, content }),
      });
      if (res.ok) {
        soundManager.playCompletion();
        setSavedSuccess(true);
        setTimeout(() => setSavedSuccess(false), 2500);
      }
    } catch (err) {
      console.error("Save note error:", err);
      soundManager.playError();
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {/* Backdrop Overlay */}
      <div
        onClick={onClose}
        style={{
          position: "fixed",
          inset: 0,
          backgroundColor: "rgba(0, 0, 0, 0.45)",
          zIndex: 998,
          backdropFilter: "blur(2px)",
        }}
      />

      {/* Slide-in Panel from Right */}
      <div
        style={{
          position: "fixed",
          top: 0,
          right: 0,
          bottom: 0,
          width: "440px",
          maxWidth: "100vw",
          backgroundColor: "var(--bg-card)",
          borderLeft: "1px solid var(--border-subtle)",
          zIndex: 999,
          display: "flex",
          flexDirection: "column",
          boxShadow: "-12px 0 40px rgba(0,0,0,0.5)",
        }}
      >
        {/* Panel Header */}
        <div
          style={{
            padding: "1.25rem 1.5rem",
            borderBottom: "1px solid var(--border-subtle)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <FileText size={18} style={{ color: "var(--accent-blue)" }} />
              <h3 style={{ fontSize: "1.1rem", fontWeight: 900, color: "var(--text-primary)" }}>
                {title}
              </h3>
            </div>
            {subtitle && (
              <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.2rem" }}>
                {subtitle}
              </p>
            )}
          </div>

          <button
            onClick={onClose}
            style={{
              padding: "0.4rem",
              borderRadius: "8px",
              backgroundColor: "transparent",
              border: "none",
              color: "var(--text-muted)",
              cursor: "pointer",
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Panel Body */}
        <div style={{ flex: 1, padding: "1.5rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
          {loading ? (
            <div style={{ padding: "3rem 0", textAlign: "center", color: "var(--text-muted)", fontSize: "0.85rem" }}>
              Loading period notes...
            </div>
          ) : (
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Record your monthly focus areas, wins, reflection points, or ideas..."
              style={{
                flex: 1,
                width: "100%",
                backgroundColor: "var(--bg-primary)",
                border: "1px solid var(--border-subtle)",
                borderRadius: "12px",
                padding: "1.2rem",
                color: "var(--text-primary)",
                fontSize: "0.92rem",
                fontFamily: "inherit",
                resize: "none",
                outline: "none",
                lineHeight: 1.6,
              }}
            />
          )}
        </div>

        {/* Panel Footer / Save Button */}
        <div
          style={{
            padding: "1.25rem 1.5rem",
            borderTop: "1px solid var(--border-subtle)",
            display: "flex",
            justifyContent: "flex-end",
            gap: "0.75rem",
          }}
        >
          <button
            onClick={handleSave}
            disabled={saving || loading}
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.5rem",
              backgroundColor: savedSuccess ? "var(--accent-green)" : "var(--accent-blue)",
              color: "#000",
              padding: "0.8rem",
              borderRadius: "10px",
              fontSize: "0.92rem",
              fontWeight: 800,
              cursor: saving || loading ? "not-allowed" : "pointer",
              opacity: saving || loading ? 0.7 : 1,
              transition: "all 0.15s ease",
            }}
          >
            {saving ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Saving Notes...</span>
              </>
            ) : savedSuccess ? (
              <>
                <Check size={16} />
                <span>Notes Saved Successfully!</span>
              </>
            ) : (
              <>
                <Save size={16} />
                <span>Save Notes</span>
              </>
            )}
          </button>
        </div>
      </div>
    </>
  );
}
