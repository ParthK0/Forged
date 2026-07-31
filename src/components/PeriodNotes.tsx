"use client";

import { useEffect, useState } from "react";
import { FileText, Save, Check, Loader2 } from "lucide-react";
import { soundManager } from "@/lib/sounds";

interface PeriodNotesProps {
  scopeType: "monthly" | "yearly";
  scopeKey: string;
  title?: string;
  placeholder?: string;
}

export default function PeriodNotes({
  scopeType,
  scopeKey,
  title = "Period Focus & Reflections",
  placeholder = "Write down key goals, milestones, reflections, or notes for this period...",
}: PeriodNotesProps) {
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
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
  }, [scopeType, scopeKey]);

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
    <div
      style={{
        backgroundColor: "var(--bg-card)",
        borderRadius: "16px",
        border: "1px solid var(--border-subtle)",
        padding: "1.5rem",
        marginTop: "1.5rem",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "1rem",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
          <FileText size={18} style={{ color: "var(--accent-blue)" }} />
          <h3 style={{ fontSize: "1rem", fontWeight: 800, color: "var(--text-primary)" }}>
            {title}
          </h3>
          <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 600 }}>
            ({scopeKey})
          </span>
        </div>

        <button
          onClick={handleSave}
          disabled={saving || loading}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.4rem",
            backgroundColor: savedSuccess ? "var(--accent-green)" : "var(--accent-blue)",
            color: "#000",
            padding: "0.45rem 0.9rem",
            borderRadius: "8px",
            fontSize: "0.8rem",
            fontWeight: 800,
            cursor: saving || loading ? "not-allowed" : "pointer",
            opacity: saving || loading ? 0.7 : 1,
            transition: "all 0.2s ease",
          }}
        >
          {saving ? (
            <>
              <Loader2 size={14} className="animate-spin" />
              <span>Saving...</span>
            </>
          ) : savedSuccess ? (
            <>
              <Check size={14} />
              <span>Saved!</span>
            </>
          ) : (
            <>
              <Save size={14} />
              <span>Save Notes</span>
            </>
          )}
        </button>
      </div>

      {/* Note Textarea */}
      {loading ? (
        <div style={{ padding: "2rem 0", textAlign: "center", color: "var(--text-muted)", fontSize: "0.85rem" }}>
          Loading notes...
        </div>
      ) : (
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={placeholder}
          rows={5}
          style={{
            width: "100%",
            backgroundColor: "var(--bg-primary)",
            border: "1px solid var(--border-subtle)",
            borderRadius: "10px",
            padding: "1rem",
            color: "var(--text-primary)",
            fontSize: "0.9rem",
            fontFamily: "inherit",
            resize: "vertical",
            outline: "none",
            lineHeight: 1.6,
          }}
        />
      )}
    </div>
  );
}
