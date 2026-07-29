"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState, useMemo, useCallback } from "react";
import {
  ReactFlow,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Node,
  Edge,
  Connection,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  Layout,
  Plus,
  StickyNote,
  CheckSquare,
  Trash2,
  Save,
  X,
} from "lucide-react";
import { soundManager } from "@/lib/sounds";
import { TaskRecord } from "@/lib/task-tree";

interface BoardRecord {
  id: string;
  name: string;
  createdAt: string;
}

export default function FlowBoardPage() {
  const [boardsList, setBoardsList] = useState<BoardRecord[]>([]);
  const [activeBoardId, setActiveBoardId] = useState<string | null>(null);
  const [tasksList, setTasksList] = useState<TaskRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // New Board Modal
  const [isNewBoardModalOpen, setIsNewBoardModalOpen] = useState(false);
  const [newBoardName, setNewBoardName] = useState("");

  // Link Task Modal
  const [isLinkTaskModalOpen, setIsLinkTaskModalOpen] = useState(false);
  const [selectedTaskIdToLink, setSelectedTaskIdToLink] = useState<string | null>(null);

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  const loadInitialData = async () => {
    try {
      const [boardsRes, tasksRes] = await Promise.all([
        fetch("/api/boards").then((r) => r.json()),
        fetch("/api/tasks").then((r) => r.json()),
      ]);

      if (Array.isArray(boardsRes)) {
        setBoardsList(boardsRes);
        if (boardsRes.length > 0) {
          setActiveBoardId(boardsRes[0].id);
        }
      }
      if (Array.isArray(tasksRes)) setTasksList(tasksRes);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  // Load Canvas for Active Board
  const loadCanvas = async (boardId: string) => {
    try {
      const res = await fetch(`/api/boards/${boardId}`);
      const data = await res.json();
      if (data && Array.isArray(data.nodes)) {
        const loadedNodes: Node[] = data.nodes.map((n: any) => ({
          id: n.id,
          type: n.type || "default",
          position: { x: n.positionX, y: n.positionY },
          data: {
            content: n.content || "",
            taskId: n.taskId || null,
          },
          style: {
            background: n.type === "note" ? "#fef08a" : "var(--bg-card)",
            color: n.type === "note" ? "#1e293b" : "var(--text-primary)",
            border: "1px solid var(--border-color)",
            borderRadius: "8px",
            padding: "12px",
            fontSize: "13px",
            width: n.width || 200,
          },
        }));

        const loadedEdges: Edge[] = data.edges.map((e: any) => ({
          id: e.id,
          source: e.sourceNodeId,
          target: e.targetNodeId,
          animated: true,
        }));

        setNodes(loadedNodes);
        setEdges(loadedEdges);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (activeBoardId) {
      loadCanvas(activeBoardId);
    }
  }, [activeBoardId]);

  const onConnect = useCallback(
    (params: Connection) => {
      soundManager.playClick();
      setEdges((eds) => addEdge({ ...params, animated: true }, eds));
    },
    [setEdges]
  );

  const handleSaveCanvas = async () => {
    if (!activeBoardId) return;
    setSaving(true);
    soundManager.playClick();
    try {
      await fetch(`/api/boards/${activeBoardId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nodes, edges }),
      });
    } catch (err) {
      soundManager.playError();
    } finally {
      setSaving(false);
    }
  };

  const handleAddNoteNode = () => {
    soundManager.playClick();
    const newNode: Node = {
      id: `note-${Date.now()}`,
      type: "default",
      position: { x: 100 + Math.random() * 100, y: 100 + Math.random() * 100 },
      data: { label: "✏️ Double click to edit note" },
      style: {
        background: "#fef08a",
        color: "#1e293b",
        borderRadius: "8px",
        padding: "12px",
        fontSize: "13px",
        fontWeight: 500,
        width: 180,
        boxShadow: "0 4px 10px rgba(0,0,0,0.15)",
      },
    };
    setNodes((nds) => [...nds, newNode]);
  };

  const handleLinkTaskNode = (taskId: string) => {
    soundManager.playClick();
    const task = tasksList.find((t) => t.id === taskId);
    if (!task) return;

    const newNode: Node = {
      id: `task-node-${taskId}-${Date.now()}`,
      type: "default",
      position: { x: 200 + Math.random() * 100, y: 150 + Math.random() * 100 },
      data: { label: `📌 Task: ${task.title}` },
      style: {
        background: "var(--bg-card)",
        color: "var(--text-primary)",
        border: "2px solid var(--accent-primary)",
        borderRadius: "8px",
        padding: "12px",
        fontSize: "13px",
        fontWeight: 600,
        width: 220,
        boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
      },
    };

    setNodes((nds) => [...nds, newNode]);
    setIsLinkTaskModalOpen(false);
  };

  const handleCreateBoard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBoardName.trim()) return;

    soundManager.playClick();
    try {
      const res = await fetch("/api/boards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newBoardName.trim() }),
      });
      const newBoard = await res.json();
      if (res.ok) {
        setBoardsList([...boardsList, newBoard]);
        setActiveBoardId(newBoard.id);
        setNewBoardName("");
        setIsNewBoardModalOpen(false);
      }
    } catch (err) {
      soundManager.playError();
    }
  };

  return (
    <div style={{ height: "calc(100vh - 120px)", display: "flex", flexDirection: "column" }}>
      {/* Header controls */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <div>
            <h2 style={{ fontSize: "1.75rem", fontWeight: 700 }}>Flow Boards</h2>
            <p style={{ color: "var(--text-secondary)", marginTop: "0.25rem" }}>
              Freeform interactive spatial canvas for project decomposition
            </p>
          </div>

          {/* Board Selector */}
          <select
            value={activeBoardId || ""}
            onChange={(e) => {
              soundManager.playClick();
              setActiveBoardId(e.target.value);
            }}
            style={{
              padding: "0.55rem 0.85rem",
              borderRadius: "8px",
              border: "1px solid var(--border-color)",
              backgroundColor: "var(--bg-card)",
              color: "var(--text-primary)",
              fontWeight: 600,
            }}
          >
            {boardsList.map((b) => (
              <option key={b.id} value={b.id}>
                📋 {b.name}
              </option>
            ))}
          </select>

          <button
            onClick={() => {
              soundManager.playWhoosh();
              setIsNewBoardModalOpen(true);
            }}
            style={{
              padding: "0.55rem 0.85rem",
              borderRadius: "8px",
              border: "1px solid var(--border-color)",
              backgroundColor: "var(--bg-card)",
              color: "var(--text-primary)",
              display: "flex",
              alignItems: "center",
              gap: "0.35rem",
              fontSize: "0.85rem",
            }}
          >
            <Plus size={16} /> New Board
          </button>
        </div>

        {/* Toolbar */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <button
            onClick={handleAddNoteNode}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.4rem",
              padding: "0.55rem 0.85rem",
              borderRadius: "8px",
              backgroundColor: "#fef08a",
              color: "#1e293b",
              fontWeight: 600,
              fontSize: "0.85rem",
            }}
          >
            <StickyNote size={16} /> Add Note
          </button>

          <button
            onClick={() => {
              soundManager.playWhoosh();
              setIsLinkTaskModalOpen(true);
            }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.4rem",
              padding: "0.55rem 0.85rem",
              borderRadius: "8px",
              backgroundColor: "var(--bg-card)",
              border: "1px solid var(--border-color)",
              color: "var(--text-primary)",
              fontWeight: 600,
              fontSize: "0.85rem",
            }}
          >
            <CheckSquare size={16} /> Link Task Tree
          </button>

          <button
            onClick={handleSaveCanvas}
            disabled={saving}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.4rem",
              padding: "0.55rem 1.1rem",
              borderRadius: "8px",
              backgroundColor: "var(--accent-primary)",
              color: "#fff",
              fontWeight: 600,
              fontSize: "0.85rem",
            }}
          >
            <Save size={16} /> {saving ? "Saving..." : "Save Canvas"}
          </button>
        </div>
      </div>

      {/* Canvas View */}
      <div
        style={{
          flex: 1,
          backgroundColor: "var(--bg-card)",
          borderRadius: "12px",
          border: "1px solid var(--border-color)",
          overflow: "hidden",
          position: "relative",
        }}
      >
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          fitView
        >
          <Background color="#374151" gap={16} />
          <Controls />
        </ReactFlow>
      </div>

      {/* New Board Modal */}
      {isNewBoardModalOpen && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 100,
          }}
        >
          <div
            style={{
              backgroundColor: "var(--bg-secondary)",
              padding: "1.5rem",
              borderRadius: "12px",
              width: "360px",
              border: "1px solid var(--border-color)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h3 style={{ fontSize: "1.1rem", fontWeight: 600 }}>Create Flow Board</h3>
              <button onClick={() => setIsNewBoardModalOpen(false)} style={{ color: "var(--text-secondary)" }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateBoard} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <label style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginBottom: "0.35rem", display: "block" }}>
                  Board Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Q3 System Architecture"
                  value={newBoardName}
                  onChange={(e) => setNewBoardName(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "0.6rem",
                    borderRadius: "6px",
                    border: "1px solid var(--border-color)",
                    backgroundColor: "var(--bg-primary)",
                    color: "var(--text-primary)",
                  }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem" }}>
                <button
                  type="button"
                  onClick={() => setIsNewBoardModalOpen(false)}
                  style={{ padding: "0.5rem 1rem", borderRadius: "6px", border: "1px solid var(--border-color)" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "0.5rem 1rem",
                    borderRadius: "6px",
                    backgroundColor: "var(--accent-primary)",
                    color: "#fff",
                    fontWeight: 600,
                  }}
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Link Task Modal */}
      {isLinkTaskModalOpen && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 100,
          }}
        >
          <div
            style={{
              backgroundColor: "var(--bg-secondary)",
              padding: "1.5rem",
              borderRadius: "12px",
              width: "400px",
              border: "1px solid var(--border-color)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h3 style={{ fontSize: "1.1rem", fontWeight: 600 }}>Link Task Tree to Canvas</h3>
              <button onClick={() => setIsLinkTaskModalOpen(false)} style={{ color: "var(--text-secondary)" }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", maxHeight: "300px", overflowY: "auto" }}>
              {tasksList.map((task) => (
                <button
                  key={task.id}
                  onClick={() => handleLinkTaskNode(task.id)}
                  style={{
                    padding: "0.65rem 0.85rem",
                    borderRadius: "8px",
                    backgroundColor: "var(--bg-primary)",
                    border: "1px solid var(--border-color)",
                    color: "var(--text-primary)",
                    textAlign: "left",
                    fontWeight: 500,
                    fontSize: "0.85rem",
                  }}
                >
                  📌 {task.title}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
