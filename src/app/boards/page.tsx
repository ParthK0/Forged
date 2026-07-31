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
  Target,
  Layout,
  Plus,
  StickyNote,
  CheckSquare,
  Trash2,
  Edit3,
  Save,
  X,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { soundManager } from "@/lib/sounds";
import { GoalRecord, buildGoalHierarchy, GoalTreeNode } from "@/lib/goals";
import { TaskRecord } from "@/lib/task-tree";
import ConfirmDialog from "@/components/ConfirmDialog";

interface BoardRecord {
  id: string;
  name: string;
  createdAt: string;
}

export default function VisualCanvasPage() {
  const [activeTab, setActiveTab] = useState<"goals" | "whiteboard">("goals");

  // Shared Data
  const [goalsList, setGoalsList] = useState<GoalRecord[]>([]);
  const [tasksList, setTasksList] = useState<TaskRecord[]>([]);
  const [boardsList, setBoardsList] = useState<BoardRecord[]>([]);
  const [activeBoardId, setActiveBoardId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Goal Modal, Edit & Delete State
  const [selectedGoalNode, setSelectedGoalNode] = useState<GoalTreeNode | null>(null);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [editingGoalNode, setEditingGoalNode] = useState<GoalTreeNode | null>(null);
  const [goalToDelete, setGoalToDelete] = useState<GoalTreeNode | null>(null);

  const [goalTitle, setGoalTitle] = useState("");
  const [period, setPeriod] = useState<"weekly" | "monthly" | "yearly">("monthly");
  const [parentGoalId, setParentGoalId] = useState<string | null>(null);

  // Freeform Whiteboard State
  const [boardToDelete, setBoardToDelete] = useState<BoardRecord | null>(null);
  const [isNewBoardModalOpen, setIsNewBoardModalOpen] = useState(false);
  const [newBoardName, setNewBoardName] = useState("");
  const [isLinkTaskModalOpen, setIsLinkTaskModalOpen] = useState(false);
  const [selectedTaskIdToLink, setSelectedTaskIdToLink] = useState<string | null>(null);

  // ReactFlow Nodes & Edges
  const [goalNodes, setGoalNodes, onGoalNodesChange] = useNodesState<any>([]);
  const [goalEdges, setGoalEdges, onGoalEdgesChange] = useEdgesState<any>([]);

  const [boardNodes, setBoardNodes, onBoardNodesChange] = useNodesState<Node>([]);
  const [boardEdges, setBoardEdges, onBoardEdgesChange] = useEdgesState<Edge>([]);

  const loadAllData = async () => {
    try {
      const [goalsRes, tasksRes, boardsRes] = await Promise.all([
        fetch("/api/goals").then((r) => r.json()),
        fetch("/api/tasks").then((r) => r.json()),
        fetch("/api/boards").then((r) => r.json()),
      ]);

      if (Array.isArray(goalsRes)) setGoalsList(goalsRes);
      if (Array.isArray(tasksRes)) setTasksList(tasksRes);
      if (Array.isArray(boardsRes)) {
        setBoardsList(boardsRes);
        if (boardsRes.length > 0 && !activeBoardId) setActiveBoardId(boardsRes[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  // Goal Tree Construction & Auto-Layout
  const goalTree = useMemo(() => {
    return buildGoalHierarchy(goalsList, tasksList);
  }, [goalsList, tasksList]);

  useEffect(() => {
    if (goalsList.length === 0) {
      setGoalNodes([]);
      setGoalEdges([]);
      return;
    }

    const rawNodes: Node[] = [];
    const rawEdges: Edge[] = [];
    const tree = buildGoalHierarchy(goalsList, tasksList);

    const levelPositions: Record<string, { x: number; y: number }> = {
      yearly: { x: 250, y: 50 },
      monthly: { x: 100, y: 220 },
      weekly: { x: 50, y: 390 },
    };

    let counts: Record<string, number> = { yearly: 0, monthly: 0, weekly: 0 };

    function traverse(node: GoalTreeNode) {
      const colorMap = {
        yearly: "#8b5cf6",
        monthly: "#3b82f6",
        weekly: "#10b981",
      };

      const p = node.period || "monthly";
      const count = counts[p] || 0;
      counts[p] = count + 1;

      const posX = (levelPositions[p]?.x || 100) + count * 260;
      const posY = levelPositions[p]?.y || 200;

      rawNodes.push({
        id: node.id,
        data: { label: `${node.title} (${node.progressPercentage}%)`, goalData: node },
        position: { x: posX, y: posY },
        style: {
          background: "var(--bg-card)",
          color: "var(--text-primary)",
          border: `2px solid ${colorMap[node.period] || "var(--accent-blue)"}`,
          borderRadius: "12px",
          padding: "12px 16px",
          fontSize: "13px",
          fontWeight: 700,
          boxShadow: "none",
          width: 230,
        },
      });

      node.children.forEach((child) => {
        rawEdges.push({
          id: `edge-${node.id}-${child.id}`,
          source: node.id,
          target: child.id,
          animated: true,
          style: { stroke: colorMap[node.period] || "var(--accent-blue)", strokeWidth: 2 },
        });
        traverse(child);
      });
    }

    tree.forEach(traverse);

    setGoalNodes(rawNodes);
    setGoalEdges(rawEdges);
  }, [goalsList, tasksList]);

  // Load Active Freeform Board Canvas
  const loadCanvas = async (boardId: string) => {
    try {
      const res = await fetch(`/api/boards/${boardId}`);
      const data = await res.json();
      if (data && Array.isArray(data.nodes)) {
        const loadedNodes: Node[] = data.nodes.map((n: any) => ({
          id: n.id,
          type: n.type || "default",
          position: { x: n.positionX, y: n.positionY },
          data: { content: n.content || "", taskId: n.taskId || null },
          style: {
            background: n.type === "note" ? "#fef08a" : "var(--bg-card)",
            color: n.type === "note" ? "#1e293b" : "var(--text-primary)",
            border: "1px solid var(--border-subtle)",
            borderRadius: "10px",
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

        setBoardNodes(loadedNodes);
        setBoardEdges(loadedEdges);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (activeBoardId && activeTab === "whiteboard") {
      loadCanvas(activeBoardId);
    }
  }, [activeBoardId, activeTab]);

  const onBoardConnect = useCallback(
    (params: Connection) => {
      soundManager.playClick();
      setBoardEdges((eds) => addEdge({ ...params, animated: true }, eds));
    },
    [setBoardEdges]
  );

  // Goal Form Modal Opener
  const handleOpenAddGoalModal = () => {
    soundManager.playWhoosh();
    setEditingGoalNode(null);
    setGoalTitle("");
    setPeriod("monthly");
    setParentGoalId(null);
    setIsGoalModalOpen(true);
  };

  const handleOpenEditGoalModal = (node: GoalTreeNode) => {
    soundManager.playWhoosh();
    setEditingGoalNode(node);
    setGoalTitle(node.title);
    setPeriod(node.period);
    setParentGoalId(node.parentGoalId || null);
    setSelectedGoalNode(null);
    setIsGoalModalOpen(true);
  };

  // Submit Add / Edit Goal
  const handleSaveGoalForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;

    soundManager.playClick();
    try {
      const isEditing = !!editingGoalNode;
      const url = isEditing ? `/api/goals/${editingGoalNode.id}` : "/api/goals";
      const method = isEditing ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: goalTitle,
          period,
          parentGoalId: parentGoalId || null,
        }),
      });

      if (res.ok) {
        soundManager.playCompletion();
        setGoalTitle("");
        setEditingGoalNode(null);
        setIsGoalModalOpen(false);
        loadAllData();
      }
    } catch (err) {
      soundManager.playError();
    }
  };

  // Delete Goal Action
  const handleDeleteGoalConfirm = async () => {
    if (!goalToDelete) return;
    soundManager.playClick();
    try {
      const res = await fetch(`/api/goals/${goalToDelete.id}`, { method: "DELETE" });
      if (res.ok) {
        soundManager.playCompletion();
        setSelectedGoalNode(null);
        setGoalToDelete(null);
        loadAllData();
      }
    } catch (err) {
      soundManager.playError();
    }
  };

  // Freeform Board Actions
  const handleCreateBoard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBoardName.trim()) return;

    soundManager.playClick();
    try {
      const res = await fetch("/api/boards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newBoardName }),
      });
      const data = await res.json();
      if (res.ok) {
        soundManager.playCompletion();
        setBoardsList((prev) => [data, ...prev]);
        setActiveBoardId(data.id);
        setNewBoardName("");
        setIsNewBoardModalOpen(false);
      }
    } catch (err) {
      soundManager.playError();
    }
  };

  const handleDeleteBoardConfirm = async () => {
    if (!boardToDelete) return;
    soundManager.playClick();
    try {
      const res = await fetch(`/api/boards/${boardToDelete.id}`, { method: "DELETE" });
      if (res.ok) {
        soundManager.playCompletion();
        const updated = boardsList.filter((b) => b.id !== boardToDelete.id);
        setBoardsList(updated);
        setActiveBoardId(updated.length > 0 ? updated[0].id : null);
        setBoardToDelete(null);
      }
    } catch (err) {
      soundManager.playError();
    }
  };

  const handleSaveCanvas = async () => {
    if (!activeBoardId) return;
    setSaving(true);
    soundManager.playClick();
    try {
      await fetch(`/api/boards/${activeBoardId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nodes: boardNodes, edges: boardEdges }),
      });
      soundManager.playCompletion();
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
      position: { x: 100 + Math.random() * 200, y: 100 + Math.random() * 200 },
      data: { content: "New sticky note..." },
      style: {
        background: "#fef08a",
        color: "#1e293b",
        border: "1px solid #eab308",
        borderRadius: "10px",
        padding: "12px",
        fontSize: "13px",
        width: 200,
        fontWeight: 600,
      },
    };
    setBoardNodes((nds) => [...nds, newNode]);
  };

  const handleAddLinkTaskNode = () => {
    if (!selectedTaskIdToLink) return;
    soundManager.playClick();

    const taskObj = tasksList.find((t) => t.id === selectedTaskIdToLink);
    if (!taskObj) return;

    const newNode: Node = {
      id: `task-node-${taskObj.id}-${Date.now()}`,
      type: "default",
      position: { x: 150 + Math.random() * 200, y: 150 + Math.random() * 200 },
      data: { content: taskObj.title, taskId: taskObj.id },
      style: {
        background: "var(--bg-card)",
        color: "var(--text-primary)",
        border: "2px solid var(--accent-blue)",
        borderRadius: "10px",
        padding: "12px",
        fontSize: "13px",
        width: 220,
        fontWeight: 700,
      },
    };

    setBoardNodes((nds) => [...nds, newNode]);
    setIsLinkTaskModalOpen(false);
  };

  const activeBoardObj = boardsList.find((b) => b.id === activeBoardId);

  return (
    <div style={{ height: "calc(100vh - 120px)", display: "flex", flexDirection: "column" }}>
      {/* Header & Mode Switcher */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
        <div>
          <h2 style={{ fontSize: "1.85rem", fontWeight: 900, letterSpacing: "-0.03em" }}>
            Visual Canvas
          </h2>
          <p style={{ color: "var(--text-secondary)", marginTop: "0.2rem", fontSize: "0.95rem" }}>
            Interactive workspace for goal roll-up trees, freeform whiteboards, and task mapping
          </p>
        </div>

        {/* Tab Switcher: Goal Tree vs Freeform Whiteboard */}
        <div
          style={{
            display: "flex",
            backgroundColor: "var(--bg-card)",
            padding: "0.3rem",
            borderRadius: "12px",
            border: "1px solid var(--border-subtle)",
            gap: "0.3rem",
          }}
        >
          <button
            onClick={() => {
              soundManager.playClick();
              setActiveTab("goals");
            }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              padding: "0.55rem 1.1rem",
              borderRadius: "9px",
              fontSize: "0.85rem",
              fontWeight: 800,
              backgroundColor: activeTab === "goals" ? "var(--accent-blue)" : "transparent",
              color: activeTab === "goals" ? "#000" : "var(--text-secondary)",
              border: "none",
              cursor: "pointer",
              transition: "all 0.15s ease",
            }}
          >
            <Target size={16} />
            <span>Goal Hierarchy Tree</span>
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              setActiveTab("whiteboard");
            }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              padding: "0.55rem 1.1rem",
              borderRadius: "9px",
              fontSize: "0.85rem",
              fontWeight: 800,
              backgroundColor: activeTab === "whiteboard" ? "var(--accent-blue)" : "transparent",
              color: activeTab === "whiteboard" ? "#000" : "var(--text-secondary)",
              border: "none",
              cursor: "pointer",
              transition: "all 0.15s ease",
            }}
          >
            <Layout size={16} />
            <span>Freeform Whiteboard</span>
          </button>
        </div>
      </div>

      {/* Main Canvas View Body */}
      {loading ? (
        <div style={{ padding: "3rem 0", textAlign: "center", color: "var(--text-muted)", fontSize: "0.9rem" }}>
          Loading visual canvas...
        </div>
      ) : activeTab === "goals" ? (
        /* TAB 1: GOAL HIERARCHY TREE */
        <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
            <div style={{ display: "flex", gap: "1.2rem", fontSize: "0.8rem", fontWeight: 700 }}>
              <span style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "#8b5cf6" }}>
                <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#8b5cf6" }} />
                Yearly Goals
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "#3b82f6" }}>
                <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#3b82f6" }} />
                Monthly Goals
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "#10b981" }}>
                <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#10b981" }} />
                Weekly Goals
              </span>
            </div>

            <button
              onClick={handleOpenAddGoalModal}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.4rem",
                backgroundColor: "var(--accent-blue)",
                color: "#000",
                padding: "0.55rem 1rem",
                borderRadius: "10px",
                fontWeight: 800,
                fontSize: "0.85rem",
                cursor: "pointer",
                border: "none",
              }}
            >
              <Plus size={16} />
              <span>Add Goal Node</span>
            </button>
          </div>

          <div
            style={{
              flex: 1,
              backgroundColor: "var(--bg-card)",
              borderRadius: "16px",
              border: "1px solid var(--border-subtle)",
              overflow: "hidden",
              position: "relative",
            }}
          >
            <ReactFlow
              nodes={goalNodes}
              edges={goalEdges}
              onNodesChange={onGoalNodesChange}
              onEdgesChange={onGoalEdgesChange}
              onNodeClick={(_, node) => {
                soundManager.playClick();
                if (node.data?.goalData) setSelectedGoalNode(node.data.goalData);
              }}
              fitView
            >
              <Background color="#272a31" gap={20} size={1} />
              <Controls />
            </ReactFlow>
          </div>
        </div>
      ) : (
        /* TAB 2: FREEFORM WHITEBOARD */
        <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
          {/* Board Selector & Action Bar */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span style={{ fontSize: "0.82rem", fontWeight: 800, color: "var(--text-muted)" }}>BOARDS:</span>
              {boardsList.map((b) => (
                <button
                  key={b.id}
                  onClick={() => {
                    soundManager.playClick();
                    setActiveBoardId(b.id);
                  }}
                  style={{
                    padding: "0.4rem 0.8rem",
                    borderRadius: "8px",
                    fontSize: "0.8rem",
                    fontWeight: 800,
                    backgroundColor: activeBoardId === b.id ? "var(--accent-blue)" : "var(--bg-card)",
                    color: activeBoardId === b.id ? "#000" : "var(--text-secondary)",
                    border: activeBoardId === b.id ? "none" : "1px solid var(--border-subtle)",
                    cursor: "pointer",
                  }}
                >
                  {b.name}
                </button>
              ))}

              <button
                onClick={() => {
                  soundManager.playClick();
                  setIsNewBoardModalOpen(true);
                }}
                style={{
                  padding: "0.4rem 0.6rem",
                  borderRadius: "8px",
                  backgroundColor: "var(--bg-card)",
                  border: "1px solid var(--border-subtle)",
                  color: "var(--accent-blue)",
                  fontSize: "0.8rem",
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                + New Board
              </button>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              {activeBoardObj && (
                <button
                  onClick={() => setBoardToDelete(activeBoardObj)}
                  style={{
                    padding: "0.5rem",
                    borderRadius: "8px",
                    backgroundColor: "rgba(255, 179, 173, 0.15)",
                    border: "1px solid rgba(255, 179, 173, 0.3)",
                    color: "var(--accent-red)",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.3rem",
                    fontSize: "0.8rem",
                    fontWeight: 700,
                  }}
                  title="Delete current board"
                >
                  <Trash2 size={15} />
                  <span>Delete Board</span>
                </button>
              )}

              <button
                onClick={handleAddNoteNode}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.4rem",
                  backgroundColor: "#fef08a",
                  color: "#1e293b",
                  padding: "0.5rem 0.9rem",
                  borderRadius: "8px",
                  fontWeight: 800,
                  fontSize: "0.8rem",
                  cursor: "pointer",
                  border: "none",
                }}
              >
                <StickyNote size={15} />
                <span>+ Sticky Note</span>
              </button>

              <button
                onClick={() => {
                  soundManager.playClick();
                  setIsLinkTaskModalOpen(true);
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.4rem",
                  backgroundColor: "var(--bg-card)",
                  color: "var(--text-primary)",
                  border: "1px solid var(--border-subtle)",
                  padding: "0.5rem 0.9rem",
                  borderRadius: "8px",
                  fontWeight: 800,
                  fontSize: "0.8rem",
                  cursor: "pointer",
                }}
              >
                <CheckSquare size={15} style={{ color: "var(--accent-green)" }} />
                <span>+ Link Task</span>
              </button>

              <button
                onClick={handleSaveCanvas}
                disabled={saving || !activeBoardId}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.4rem",
                  backgroundColor: "var(--accent-blue)",
                  color: "#000",
                  padding: "0.5rem 1rem",
                  borderRadius: "8px",
                  fontWeight: 800,
                  fontSize: "0.8rem",
                  cursor: saving ? "not-allowed" : "pointer",
                  border: "none",
                }}
              >
                <Save size={15} />
                <span>{saving ? "Saving..." : "Save Canvas"}</span>
              </button>
            </div>
          </div>

          <div
            style={{
              flex: 1,
              backgroundColor: "var(--bg-card)",
              borderRadius: "16px",
              border: "1px solid var(--border-subtle)",
              overflow: "hidden",
              position: "relative",
            }}
          >
            <ReactFlow
              nodes={boardNodes}
              edges={boardEdges}
              onNodesChange={onBoardNodesChange}
              onEdgesChange={onBoardEdgesChange}
              onConnect={onBoardConnect}
              fitView
            >
              <Background color="#272a31" gap={20} size={1} />
              <Controls />
            </ReactFlow>
          </div>
        </div>
      )}

      {/* Goal Details & Actions Drawer Modal */}
      {selectedGoalNode && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0, 0, 0, 0.5)",
            zIndex: 999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              backgroundColor: "var(--bg-card)",
              borderRadius: "16px",
              padding: "1.5rem",
              maxWidth: "480px",
              width: "100%",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Sparkles size={18} style={{ color: "var(--accent-blue)" }} />
                <h3 style={{ fontSize: "1.1rem", fontWeight: 900 }}>{selectedGoalNode.title}</h3>
              </div>
              <button
                onClick={() => setSelectedGoalNode(null)}
                style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer" }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: "1rem" }}>
              <div>Period: <strong style={{ textTransform: "capitalize", color: "var(--accent-blue)" }}>{selectedGoalNode.period}</strong></div>
              <div>Calculated Roll-Up Progress: <strong style={{ color: "var(--accent-green)" }}>{selectedGoalNode.progressPercentage}%</strong></div>
            </div>

            <div style={{ marginBottom: "1.25rem" }}>
              <h4 style={{ fontSize: "0.8rem", fontWeight: 800, color: "var(--text-muted)", textTransform: "uppercase", marginBottom: "0.5rem" }}>
                Linked Direct Tasks ({selectedGoalNode.linkedTasks.length})
              </h4>
              {selectedGoalNode.linkedTasks.length === 0 ? (
                <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>No direct tasks linked to this goal.</div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                  {selectedGoalNode.linkedTasks.map((t) => (
                    <div key={t.id} style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem", backgroundColor: "var(--bg-primary)", padding: "0.5rem", borderRadius: "6px" }}>
                      <CheckCircle2 size={15} style={{ color: t.completed ? "var(--accent-green)" : "var(--text-muted)" }} />
                      <span style={{ textDecoration: t.completed ? "line-through" : "none", color: t.completed ? "var(--text-muted)" : "var(--text-primary)" }}>
                        {t.title}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Action Buttons: Edit & Delete */}
            <div style={{ display: "flex", gap: "0.6rem" }}>
              <button
                onClick={() => handleOpenEditGoalModal(selectedGoalNode)}
                style={{
                  flex: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "0.4rem",
                  padding: "0.65rem",
                  borderRadius: "9px",
                  backgroundColor: "var(--bg-card-high)",
                  border: "1px solid var(--border-subtle)",
                  color: "var(--accent-blue)",
                  fontWeight: 800,
                  fontSize: "0.85rem",
                  cursor: "pointer",
                }}
              >
                <Edit3 size={15} />
                <span>Edit Goal</span>
              </button>

              <button
                onClick={() => {
                  setGoalToDelete(selectedGoalNode);
                }}
                style={{
                  flex: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "0.4rem",
                  padding: "0.65rem",
                  borderRadius: "9px",
                  backgroundColor: "rgba(255, 179, 173, 0.15)",
                  border: "1px solid rgba(255, 179, 173, 0.3)",
                  color: "var(--accent-red)",
                  fontWeight: 800,
                  fontSize: "0.85rem",
                  cursor: "pointer",
                }}
              >
                <Trash2 size={15} />
                <span>Delete Goal</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add or Edit Goal Node */}
      {isGoalModalOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0, 0, 0, 0.5)",
            zIndex: 999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              backgroundColor: "var(--bg-card)",
              borderRadius: "16px",
              padding: "1.5rem",
              maxWidth: "420px",
              width: "100%",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
              <h3 style={{ fontSize: "1.1rem", fontWeight: 900 }}>
                {editingGoalNode ? "Edit Goal Node" : "Forge Goal Node"}
              </h3>
              <button onClick={() => setIsGoalModalOpen(false)} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer" }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveGoalForm} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.3rem" }}>
                  Goal Title
                </label>
                <input
                  type="text"
                  required
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  placeholder="e.g. Master Data Structures"
                  style={{
                    width: "100%",
                    padding: "0.65rem 0.85rem",
                    borderRadius: "8px",
                    backgroundColor: "var(--bg-primary)",
                    border: "1px solid var(--border-subtle)",
                    color: "var(--text-primary)",
                    fontSize: "0.9rem",
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.3rem" }}>
                  Goal Scope / Period
                </label>
                <select
                  value={period}
                  onChange={(e: any) => setPeriod(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "0.65rem 0.85rem",
                    borderRadius: "8px",
                    backgroundColor: "var(--bg-primary)",
                    border: "1px solid var(--border-subtle)",
                    color: "var(--text-primary)",
                    fontSize: "0.9rem",
                  }}
                >
                  <option value="weekly">Weekly Goal</option>
                  <option value="monthly">Monthly Goal</option>
                  <option value="yearly">Yearly Goal</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.3rem" }}>
                  Parent Goal (Optional)
                </label>
                <select
                  value={parentGoalId || ""}
                  onChange={(e) => setParentGoalId(e.target.value || null)}
                  style={{
                    width: "100%",
                    padding: "0.65rem 0.85rem",
                    borderRadius: "8px",
                    backgroundColor: "var(--bg-primary)",
                    border: "1px solid var(--border-subtle)",
                    color: "var(--text-primary)",
                    fontSize: "0.9rem",
                  }}
                >
                  <option value="">-- No Parent (Root Goal) --</option>
                  {goalsList
                    .filter((g) => g.id !== editingGoalNode?.id)
                    .map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title} ({g.period})
                      </option>
                    ))}
                </select>
              </div>

              <button
                type="submit"
                style={{
                  width: "100%",
                  padding: "0.75rem",
                  borderRadius: "10px",
                  backgroundColor: "var(--accent-blue)",
                  color: "#000",
                  fontWeight: 800,
                  fontSize: "0.9rem",
                  border: "none",
                  cursor: "pointer",
                  marginTop: "0.5rem",
                }}
              >
                {editingGoalNode ? "Save Goal Changes" : "Create Goal Node"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: New Freeform Board */}
      {isNewBoardModalOpen && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.5)", zIndex: 999, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ backgroundColor: "var(--bg-card)", borderRadius: "16px", padding: "1.5rem", maxWidth: "380px", width: "100%", border: "1px solid var(--border-subtle)" }}>
            <h3 style={{ fontSize: "1.1rem", fontWeight: 900, marginBottom: "1rem" }}>Create Freeform Board</h3>
            <form onSubmit={handleCreateBoard} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <input
                type="text"
                required
                value={newBoardName}
                onChange={(e) => setNewBoardName(e.target.value)}
                placeholder="Board Name (e.g. Brainstorming)"
                style={{ width: "100%", padding: "0.65rem 0.85rem", borderRadius: "8px", backgroundColor: "var(--bg-primary)", border: "1px solid var(--border-subtle)", color: "var(--text-primary)" }}
              />
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <button type="button" onClick={() => setIsNewBoardModalOpen(false)} style={{ flex: 1, padding: "0.6rem", borderRadius: "8px", backgroundColor: "var(--bg-card-high)", border: "none", color: "var(--text-secondary)", cursor: "pointer", fontWeight: 700 }}>
                  Cancel
                </button>
                <button type="submit" style={{ flex: 1, padding: "0.6rem", borderRadius: "8px", backgroundColor: "var(--accent-blue)", border: "none", color: "#000", cursor: "pointer", fontWeight: 800 }}>
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Link Task to Freeform Whiteboard */}
      {isLinkTaskModalOpen && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.5)", zIndex: 999, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ backgroundColor: "var(--bg-card)", borderRadius: "16px", padding: "1.5rem", maxWidth: "420px", width: "100%", border: "1px solid var(--border-subtle)" }}>
            <h3 style={{ fontSize: "1.1rem", fontWeight: 900, marginBottom: "1rem" }}>Link Task Card</h3>
            <div style={{ marginBottom: "1rem" }}>
              <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.3rem" }}>Select Task</label>
              <select
                value={selectedTaskIdToLink || ""}
                onChange={(e) => setSelectedTaskIdToLink(e.target.value)}
                style={{ width: "100%", padding: "0.65rem 0.85rem", borderRadius: "8px", backgroundColor: "var(--bg-primary)", border: "1px solid var(--border-subtle)", color: "var(--text-primary)" }}
              >
                <option value="">-- Select a Task --</option>
                {tasksList.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title} ({t.lifeArea})
                  </option>
                ))}
              </select>
            </div>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button type="button" onClick={() => setIsLinkTaskModalOpen(false)} style={{ flex: 1, padding: "0.6rem", borderRadius: "8px", backgroundColor: "var(--bg-card-high)", border: "none", color: "var(--text-secondary)", cursor: "pointer", fontWeight: 700 }}>
                Cancel
              </button>
              <button onClick={handleAddLinkTaskNode} disabled={!selectedTaskIdToLink} style={{ flex: 1, padding: "0.6rem", borderRadius: "8px", backgroundColor: "var(--accent-blue)", border: "none", color: "#000", cursor: "pointer", fontWeight: 800, opacity: selectedTaskIdToLink ? 1 : 0.5 }}>
                Add to Board
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Goal Confirmation */}
      <ConfirmDialog
        isOpen={!!goalToDelete}
        title="Delete Goal Node"
        message={`Are you sure you want to delete the goal node "${goalToDelete?.title}"?`}
        confirmLabel="Delete Goal"
        onConfirm={handleDeleteGoalConfirm}
        onCancel={() => setGoalToDelete(null)}
      />

      {/* Delete Freeform Board Confirmation */}
      <ConfirmDialog
        isOpen={!!boardToDelete}
        title="Delete Whiteboard Canvas"
        message={`Are you sure you want to delete the canvas board "${boardToDelete?.name}"?`}
        confirmLabel="Delete Canvas"
        onConfirm={handleDeleteBoardConfirm}
        onCancel={() => setBoardToDelete(null)}
      />
    </div>
  );
}
