"use client";

import React, { createContext, useContext, useState, ReactNode } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

export type ToastType = "success" | "error" | "info";

export interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
}

interface ToastContextType {
  showToast: (title: string, type?: ToastType, message?: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = (title: string, type: ToastType = "success", message?: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, type, title, message }]);

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {/* Toast Render Container */}
      <div
        style={{
          position: "fixed",
          bottom: "1.5rem",
          right: "1.5rem",
          zIndex: 9999,
          display: "flex",
          flexDirection: "column",
          gap: "0.75rem",
          maxWidth: "360px",
          width: "100%",
          pointerEvents: "none",
        }}
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            style={{
              pointerEvents: "auto",
              backgroundColor: "var(--bg-secondary)",
              border: `1px solid ${
                t.type === "success"
                  ? "var(--accent-success)"
                  : t.type === "error"
                  ? "var(--accent-danger)"
                  : "var(--accent-blue)"
              }`,
              borderRadius: "12px",
              padding: "0.85rem 1rem",
              boxShadow: "0 10px 25px rgba(0,0,0,0.4)",
              display: "flex",
              alignItems: "flex-start",
              gap: "0.75rem",
              animation: "slideIn 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
            }}
          >
            <div style={{ marginTop: "0.15rem" }}>
              {t.type === "success" && <CheckCircle2 size={18} style={{ color: "var(--accent-success)" }} />}
              {t.type === "error" && <AlertCircle size={18} style={{ color: "var(--accent-danger)" }} />}
              {t.type === "info" && <Info size={18} style={{ color: "var(--accent-blue)" }} />}
            </div>

            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: "0.88rem" }}>{t.title}</div>
              {t.message && (
                <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)", marginTop: "0.15rem" }}>
                  {t.message}
                </div>
              )}
            </div>

            <button onClick={() => removeToast(t.id)} style={{ color: "var(--text-muted)", cursor: "pointer" }}>
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return context;
}
