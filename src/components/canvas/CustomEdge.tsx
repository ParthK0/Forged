"use client";

import React from "react";
import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  getSmoothStepPath,
  EdgeProps,
} from "@xyflow/react";
import { X } from "lucide-react";
import { soundManager } from "@/lib/sounds";

export function CustomEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  markerEnd,
  label,
  selected,
  data,
}: any) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const onEdgeClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (data?.onDeleteEdge) {
      soundManager.playClick();
      data.onDeleteEdge(id);
    }
  };

  return (
    <>
      <BaseEdge
        path={edgePath}
        markerEnd={markerEnd}
        style={{
          ...style,
          strokeWidth: selected ? 3 : style.strokeWidth || 2,
          stroke: selected ? "var(--accent-blue)" : style.stroke || "var(--accent-blue)",
          transition: "all 0.15s ease",
        }}
      />
      {(label || selected) && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              fontSize: "0.72rem",
              pointerEvents: "all",
              zIndex: 10,
              display: "flex",
              alignItems: "center",
              gap: "0.3rem",
              backgroundColor: "var(--bg-card)",
              border: "1px solid var(--border-subtle)",
              padding: "0.15rem 0.45rem",
              borderRadius: "6px",
              color: "var(--text-primary)",
              fontWeight: 700,
              boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
            }}
            className="nodrag nopan"
          >
            <span>{label || "link"}</span>
            {selected && (
              <button
                onClick={onEdgeClick}
                style={{
                  background: "rgba(255, 179, 173, 0.2)",
                  border: "none",
                  borderRadius: "4px",
                  color: "var(--accent-red)",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "0.1rem",
                }}
                title="Delete Link"
              >
                <X size={12} />
              </button>
            )}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
