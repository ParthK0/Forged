"use client";

import { AlertTriangle, X } from "lucide-react";

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  isDanger?: boolean;
}

export default function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmLabel = "Confirm",
  onConfirm,
  onCancel,
  isDanger = true,
}: ConfirmDialogProps) {
  if (!isOpen) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0, 0, 0, 0.75)",
        backdropFilter: "blur(4px)",
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
        animation: "fadeIn 0.15s ease",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "420px",
          backgroundColor: "var(--bg-secondary)",
          border: "1px solid var(--border-color)",
          borderRadius: "16px",
          padding: "1.5rem",
          boxShadow: "0 25px 50px rgba(0,0,0,0.5)",
          position: "relative",
        }}
      >
        <button
          onClick={onCancel}
          style={{
            position: "absolute",
            right: "1rem",
            top: "1rem",
            color: "var(--text-muted)",
          }}
        >
          <X size={18} />
        </button>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.75rem" }}>
          {isDanger && (
            <div
              style={{
                padding: "0.5rem",
                borderRadius: "10px",
                backgroundColor: "rgba(239, 68, 68, 0.15)",
                color: "var(--accent-danger)",
              }}
            >
              <AlertTriangle size={20} />
            </div>
          )}
          <h3 style={{ fontSize: "1.15rem", fontWeight: 800 }}>{title}</h3>
        </div>

        <p style={{ color: "var(--text-secondary)", fontSize: "0.88rem", lineHeight: 1.5, marginBottom: "1.5rem" }}>
          {message}
        </p>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
          <button
            onClick={onCancel}
            style={{
              padding: "0.5rem 1rem",
              borderRadius: "8px",
              backgroundColor: "var(--bg-card)",
              border: "1px solid var(--border-color)",
              color: "var(--text-primary)",
              fontSize: "0.85rem",
              fontWeight: 600,
            }}
          >
            Cancel
          </button>

          <button
            onClick={onConfirm}
            style={{
              padding: "0.5rem 1rem",
              borderRadius: "8px",
              backgroundColor: isDanger ? "var(--accent-danger)" : "var(--accent-blue)",
              color: isDanger ? "#410004" : "#000",
              fontSize: "0.85rem",
              fontWeight: 800,
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
