"use client";

import React, { useState } from "react";
import { Handle, Position, NodeProps } from "@xyflow/react";
import {
  StickyNote,
  CheckSquare,
  Target,
  Code,
  ListTodo,
  Image as ImageIcon,
  Square,
  Circle,
  Copy,
  Trash2,
  Check,
  Plus,
  Sparkles,
  Layers,
} from "lucide-react";
import { soundManager } from "@/lib/sounds";

export interface NodeData {
  title?: string;
  content?: string;
  nodeType?: "note" | "shape" | "task" | "goal" | "code" | "checklist" | "media";
  shapeType?: "rectangle" | "card" | "pill" | "circle" | "frame";
  bgColor?: string;
  textColor?: string;
  borderColor?: string;
  borderStyle?: "solid" | "dashed" | "dotted" | "glow" | "none";
  borderWidth?: number;
  fontSize?: "sm" | "md" | "lg" | "xl";
  textAlign?: "left" | "center" | "right";
  // Task specific
  taskId?: string;
  completed?: boolean;
  lifeArea?: string;
  // Goal specific
  goalId?: string;
  period?: string;
  progress?: number;
  // Code specific
  language?: string;
  codeSnippet?: string;
  // Checklist specific
  items?: Array<{ id: string; text: string; done: boolean }>;
  // Media specific
  imageUrl?: string;
  // Callbacks passed via data
  onToggleTask?: (taskId: string, currentStatus: boolean) => void;
  onUpdateChecklist?: (items: Array<{ id: string; text: string; done: boolean }>) => void;
  onSelectNode?: () => void;
  onDeleteNode?: () => void;
}

export function CustomCanvasNode({ id, data, selected }: any) {
  const nodeData: NodeData = data || {};
  const nodeType = nodeData.nodeType || "note";
  const shapeType = nodeData.shapeType || "card";
  const fontSize = nodeData.fontSize || "md";

  const [newItemText, setNewItemText] = useState("");
  const [copied, setCopied] = useState(false);

  // Background and Text colors
  const defaultBgMap: Record<string, string> = {
    note: "#fef08a", // Yellow
    shape: "var(--bg-card)",
    task: "var(--bg-card)",
    goal: "var(--bg-card)",
    code: "#13161c",
    checklist: "var(--bg-card)",
    media: "var(--bg-card)",
  };

  const defaultTextMap: Record<string, string> = {
    note: "#1e293b",
    shape: "var(--text-primary)",
    task: "var(--text-primary)",
    goal: "var(--text-primary)",
    code: "#e2e8f0",
    checklist: "var(--text-primary)",
    media: "var(--text-primary)",
  };

  const bgColor = nodeData.bgColor || defaultBgMap[nodeType] || "var(--bg-card)";
  const textColor = nodeData.textColor || defaultTextMap[nodeType] || "var(--text-primary)";
  const borderColor = nodeData.borderColor || (nodeType === "note" ? "#eab308" : "var(--border-subtle)");
  const borderStyle = nodeData.borderStyle || "solid";
  const borderWidth = nodeData.borderWidth ?? (selected ? 2 : 1);

  const fontSizeCss: Record<string, string> = {
    sm: "0.78rem",
    md: "0.88rem",
    lg: "1.05rem",
    xl: "1.25rem",
  };

  // Border Radius based on shapeType
  const borderRadiusMap: Record<string, string> = {
    rectangle: "4px",
    card: "12px",
    pill: "9999px",
    circle: "50%",
    frame: "16px",
  };

  const borderRadius = borderRadiusMap[shapeType] || "12px";

  // Handle Box Shadow for Glow style
  const getBoxShadow = () => {
    if (selected) return `0 0 0 3px var(--accent-blue), 0 8px 24px rgba(0,0,0,0.3)`;
    if (borderStyle === "glow") return `0 0 15px ${borderColor}`;
    return "0 4px 14px rgba(0, 0, 0, 0.15)";
  };

  // Inline Checklist toggle
  const handleToggleCheckitem = (idx: number) => {
    if (!nodeData.items) return;
    soundManager.playClick();
    const updated = nodeData.items.map((item, i) =>
      i === idx ? { ...item, done: !item.done } : item
    );
    if (nodeData.onUpdateChecklist) {
      nodeData.onUpdateChecklist(updated);
    }
  };

  const handleAddCheckitem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemText.trim()) return;
    soundManager.playClick();
    const newItem = { id: `item-${Date.now()}`, text: newItemText.trim(), done: false };
    const updated = [...(nodeData.items || []), newItem];
    setNewItemText("");
    if (nodeData.onUpdateChecklist) {
      nodeData.onUpdateChecklist(updated);
    }
  };

  const handleCopyCode = () => {
    if (!nodeData.codeSnippet) return;
    navigator.clipboard.writeText(nodeData.codeSnippet);
    soundManager.playCompletion();
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      style={{
        position: "relative",
        backgroundColor: bgColor,
        color: textColor,
        border: `${borderWidth}px ${borderStyle === "glow" ? "solid" : borderStyle} ${
          selected ? "var(--accent-blue)" : borderColor
        }`,
        borderRadius: borderRadius,
        padding: shapeType === "circle" ? "1.5rem" : "0.85rem 1rem",
        boxShadow: getBoxShadow(),
        fontSize: fontSizeCss[fontSize] || "0.88rem",
        textAlign: nodeData.textAlign || "left",
        width: shapeType === "circle" ? "160px" : "100%",
        height: shapeType === "circle" ? "160px" : "auto",
        display: shapeType === "circle" ? "flex" : "block",
        flexDirection: "column",
        alignItems: shapeType === "circle" ? "center" : "stretch",
        justifyContent: shapeType === "circle" ? "center" : "flex-start",
        transition: "all 0.15s ease",
        minWidth: "180px",
        maxWidth: "360px",
      }}
    >
      {/* 4 Handles for Multi-Directional Figma Linking */}
      <Handle
        type="target"
        position={Position.Top}
        id="top-target"
        style={{
          width: 10,
          height: 10,
          backgroundColor: selected ? "var(--accent-blue)" : "var(--bg-card-high)",
          border: "2px solid var(--accent-blue)",
        }}
      />
      <Handle
        type="source"
        position={Position.Top}
        id="top-source"
        style={{
          width: 10,
          height: 10,
          backgroundColor: selected ? "var(--accent-blue)" : "var(--bg-card-high)",
          border: "2px solid var(--accent-blue)",
          opacity: 0,
        }}
      />

      <Handle
        type="target"
        position={Position.Right}
        id="right-target"
        style={{
          width: 10,
          height: 10,
          backgroundColor: selected ? "var(--accent-blue)" : "var(--bg-card-high)",
          border: "2px solid var(--accent-blue)",
        }}
      />
      <Handle
        type="source"
        position={Position.Right}
        id="right-source"
        style={{
          width: 10,
          height: 10,
          backgroundColor: selected ? "var(--accent-blue)" : "var(--bg-card-high)",
          border: "2px solid var(--accent-blue)",
          opacity: 0,
        }}
      />

      <Handle
        type="target"
        position={Position.Bottom}
        id="bottom-target"
        style={{
          width: 10,
          height: 10,
          backgroundColor: selected ? "var(--accent-blue)" : "var(--bg-card-high)",
          border: "2px solid var(--accent-blue)",
        }}
      />
      <Handle
        type="source"
        position={Position.Bottom}
        id="bottom-source"
        style={{
          width: 10,
          height: 10,
          backgroundColor: selected ? "var(--accent-blue)" : "var(--bg-card-high)",
          border: "2px solid var(--accent-blue)",
          opacity: 0,
        }}
      />

      <Handle
        type="target"
        position={Position.Left}
        id="left-target"
        style={{
          width: 10,
          height: 10,
          backgroundColor: selected ? "var(--accent-blue)" : "var(--bg-card-high)",
          border: "2px solid var(--accent-blue)",
        }}
      />
      <Handle
        type="source"
        position={Position.Left}
        id="left-source"
        style={{
          width: 10,
          height: 10,
          backgroundColor: selected ? "var(--accent-blue)" : "var(--bg-card-high)",
          border: "2px solid var(--accent-blue)",
          opacity: 0,
        }}
      />

      {/* Node Header Badge / Type indicator */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "0.4rem",
          gap: "0.5rem",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
          {nodeType === "note" && <StickyNote size={15} style={{ color: "#d97706" }} />}
          {nodeType === "shape" && <Layers size={15} style={{ color: "var(--accent-blue)" }} />}
          {nodeType === "task" && <CheckSquare size={15} style={{ color: "var(--accent-green)" }} />}
          {nodeType === "goal" && <Target size={15} style={{ color: "#8b5cf6" }} />}
          {nodeType === "code" && <Code size={15} style={{ color: "#38bdf8" }} />}
          {nodeType === "checklist" && <ListTodo size={15} style={{ color: "#f43f5e" }} />}
          {nodeType === "media" && <ImageIcon size={15} style={{ color: "#a855f7" }} />}

          <span
            style={{
              fontSize: "0.72rem",
              fontWeight: 800,
              textTransform: "uppercase",
              letterSpacing: "0.04em",
              opacity: 0.8,
            }}
          >
            {nodeData.title || nodeType}
          </span>
        </div>

        {nodeData.lifeArea && (
          <span
            style={{
              fontSize: "0.68rem",
              padding: "0.15rem 0.4rem",
              borderRadius: "4px",
              backgroundColor: "rgba(59, 130, 246, 0.15)",
              color: "var(--accent-blue)",
              fontWeight: 700,
              textTransform: "capitalize",
            }}
          >
            {nodeData.lifeArea}
          </span>
        )}
      </div>

      {/* NODE BODY CONTENT BASED ON TYPE */}

      {/* 1. Sticky Note / General Text */}
      {(nodeType === "note" || nodeType === "shape") && (
        <div style={{ wordBreak: "break-word", whiteSpace: "pre-wrap", fontWeight: 500 }}>
          {nodeData.content || "Empty node content..."}
        </div>
      )}

      {/* 2. Linked Task Node */}
      {nodeType === "task" && (
        <div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              marginTop: "0.2rem",
              cursor: "pointer",
            }}
            onClick={(e) => {
              e.stopPropagation();
              if (nodeData.taskId && nodeData.onToggleTask) {
                nodeData.onToggleTask(nodeData.taskId, !nodeData.completed);
              }
            }}
          >
            <div
              style={{
                width: 18,
                height: 18,
                borderRadius: 4,
                border: "2px solid var(--accent-green)",
                backgroundColor: nodeData.completed ? "var(--accent-green)" : "transparent",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#000",
                transition: "all 0.15s ease",
              }}
            >
              {nodeData.completed && <Check size={14} strokeWidth={3} />}
            </div>

            <span
              style={{
                fontWeight: 700,
                textDecoration: nodeData.completed ? "line-through" : "none",
                opacity: nodeData.completed ? 0.6 : 1,
              }}
            >
              {nodeData.content || "Linked Task"}
            </span>
          </div>
        </div>
      )}

      {/* 3. Goal Node */}
      {nodeType === "goal" && (
        <div>
          <div style={{ fontWeight: 700, marginBottom: "0.4rem" }}>
            {nodeData.content || "Goal Objective"}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.72rem", opacity: 0.8, marginBottom: "0.2rem" }}>
            <span>Progress</span>
            <span style={{ fontWeight: 800 }}>{nodeData.progress ?? 0}%</span>
          </div>
          <div
            style={{
              height: 6,
              width: "100%",
              backgroundColor: "rgba(255,255,255,0.15)",
              borderRadius: 4,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${nodeData.progress ?? 0}%`,
                backgroundColor: "#8b5cf6",
                borderRadius: 4,
                transition: "width 0.3s ease",
              }}
            />
          </div>
        </div>
      )}

      {/* 4. Code Block Node */}
      {nodeType === "code" && (
        <div style={{ position: "relative" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontSize: "0.68rem",
              color: "#94a3b8",
              marginBottom: "0.3rem",
            }}
          >
            <span>{nodeData.language || "typescript"}</span>
            <button
              onClick={handleCopyCode}
              style={{
                background: "none",
                border: "none",
                color: "#94a3b8",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "0.2rem",
              }}
              title="Copy snippet"
            >
              {copied ? <Check size={12} style={{ color: "var(--accent-green)" }} /> : <Copy size={12} />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
          </div>
          <pre
            style={{
              margin: 0,
              fontFamily: "monospace",
              fontSize: "0.78rem",
              backgroundColor: "#0d1117",
              padding: "0.5rem",
              borderRadius: "6px",
              color: "#38bdf8",
              overflowX: "auto",
            }}
          >
            <code>{nodeData.codeSnippet || nodeData.content || "// Code block..."}</code>
          </pre>
        </div>
      )}

      {/* 5. Mini Checklist Node */}
      {nodeType === "checklist" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
          {(nodeData.items || []).map((item, idx) => (
            <div
              key={item.id || idx}
              onClick={() => handleToggleCheckitem(idx)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.4rem",
                fontSize: "0.82rem",
                cursor: "pointer",
              }}
            >
              <div
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: 3,
                  border: "1px solid var(--border-subtle)",
                  backgroundColor: item.done ? "#f43f5e" : "transparent",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#fff",
                }}
              >
                {item.done && <Check size={10} strokeWidth={3} />}
              </div>
              <span
                style={{
                  textDecoration: item.done ? "line-through" : "none",
                  opacity: item.done ? 0.5 : 1,
                  fontWeight: 500,
                }}
              >
                {item.text}
              </span>
            </div>
          ))}

          {/* Quick Add Checklist item */}
          <form onSubmit={handleAddCheckitem} style={{ display: "flex", gap: "0.3rem", marginTop: "0.3rem" }}>
            <input
              type="text"
              placeholder="+ Add item..."
              value={newItemText}
              onChange={(e) => setNewItemText(e.target.value)}
              style={{
                flex: 1,
                fontSize: "0.75rem",
                padding: "0.25rem 0.4rem",
                borderRadius: "4px",
                border: "1px solid var(--border-subtle)",
                backgroundColor: "var(--bg-primary)",
                color: "var(--text-primary)",
              }}
            />
            <button
              type="submit"
              style={{
                background: "var(--accent-blue)",
                color: "#000",
                border: "none",
                borderRadius: "4px",
                padding: "0 0.4rem",
                cursor: "pointer",
                fontWeight: 800,
                fontSize: "0.75rem",
              }}
            >
              <Plus size={12} />
            </button>
          </form>
        </div>
      )}

      {/* 6. Media / Banner Node */}
      {nodeType === "media" && (
        <div>
          {nodeData.imageUrl && (
            <img
              src={nodeData.imageUrl}
              alt="Banner"
              style={{
                width: "100%",
                height: "90px",
                objectFit: "cover",
                borderRadius: "6px",
                marginBottom: "0.4rem",
              }}
            />
          )}
          <div style={{ fontWeight: 600, fontSize: "0.85rem" }}>
            {nodeData.content || "Media card banner..."}
          </div>
        </div>
      )}
    </div>
  );
}
