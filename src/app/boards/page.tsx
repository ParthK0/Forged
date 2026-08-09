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
  MiniMap,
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
  Copy,
  Layers,
  Code,
  ListTodo,
  Image as ImageIcon,
  Palette,
  Sliders,
  Type,
  Maximize2,
  Square,
  Circle,
  Minimize2,
  Zap,
} from "lucide-react";
import { soundManager } from "@/lib/sounds";
import { GoalRecord, buildGoalHierarchy, GoalTreeNode } from "@/lib/goals";
import { TaskRecord } from "@/lib/task-tree";
import ConfirmDialog from "@/components/ConfirmDialog";
import { CustomCanvasNode } from "@/components/canvas/CustomCanvasNode";
import { CustomEdge } from "@/components/canvas/CustomEdge";

interface BoardRecord {
  id: string;
  name: string;
  createdAt: string;
}

export default function VisualCanvasPage() {
  const [activeTab, setActiveTab] = useState<"goals" | "whiteboard">("whiteboard");

  // Shared Data
  const [goalsList, setGoalsList] = useState<GoalRecord[]>([]);
  const [tasksList, setTasksList] = useState<TaskRecord[]>([]);
  const [boardsList, setBoardsList] = useState<BoardRecord[]>([]);
  const [activeBoardId, setActiveBoardId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Selection & Inspector State for Whiteboard
  const [selectedBoardNodeId, setSelectedBoardNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  // Goal Modal, Edit & Delete State
  const [selectedGoalNode, setSelectedGoalNode] = useState<GoalTreeNode | null>(null);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [editingGoalNode, setEditingGoalNode] = useState<GoalTreeNode | null>(null);
  const [goalToDelete, setGoalToDelete] = useState<GoalTreeNode | null>(null);

  const [goalTitle, setGoalTitle] = useState("");
  const [period, setPeriod] = useState<"weekly" | "monthly" | "yearly">("monthly");
  const [parentGoalId, setParentGoalId] = useState<string | null>(null);

  // Freeform Board State
  const [boardToDelete, setBoardToDelete] = useState<BoardRecord | null>(null);
  const [isNewBoardModalOpen, setIsNewBoardModalOpen] = useState(false);
  const [newBoardName, setNewBoardName] = useState("");
  const [isLinkTaskModalOpen, setIsLinkTaskModalOpen] = useState(false);
  const [isLinkGoalModalOpen, setIsLinkGoalModalOpen] = useState(false);
  const [selectedTaskIdToLink, setSelectedTaskIdToLink] = useState<string | null>(null);
  const [selectedGoalIdToLink, setSelectedGoalIdToLink] = useState<string | null>(null);

  // ReactFlow Nodes & Edges
  const [goalNodes, setGoalNodes, onGoalNodesChange] = useNodesState<any>([]);
  const [goalEdges, setGoalEdges, onGoalEdgesChange] = useEdgesState<any>([]);

  const [boardNodes, setBoardNodes, onBoardNodesChange] = useNodesState<Node>([]);
  const [boardEdges, setBoardEdges, onBoardEdgesChange] = useEdgesState<Edge>([]);

  // Register Custom Node Types & Edge Types outside re-renders
  const nodeTypes = useMemo(
    () => ({
      customCanvasNode: CustomCanvasNode,
      note: CustomCanvasNode,
      shape: CustomCanvasNode,
      task: CustomCanvasNode,
      linked_task: CustomCanvasNode,
      goal: CustomCanvasNode,
      code: CustomCanvasNode,
      checklist: CustomCanvasNode,
      media: CustomCanvasNode,
    }),
    []
  );

  const edgeTypes = useMemo(
    () => ({
      customEdge: CustomEdge,
      default: CustomEdge,
    }),
    []
  );

  const loadAllData = useCallback(async () => {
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
        setActiveBoardId((prev) => {
          if (!prev && boardsRes.length > 0) return boardsRes[0].id;
          return prev;
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // Interactive Task Toggle Handler for Nodes
  const handleToggleTask = useCallback(
    async (taskId: string, newCompletedState: boolean) => {
      soundManager.playClick();
      try {
        const res = await fetch(`/api/tasks/${taskId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ completed: newCompletedState }),
        });
        if (res.ok) {
          if (newCompletedState) soundManager.playCompletion();
          setTasksList((prev) =>
            prev.map((t) => (t.id === taskId ? { ...t, completed: newCompletedState } : t))
          );
          setBoardNodes((nds) =>
            nds.map((node) => {
              if (node.data?.taskId === taskId) {
                return {
                  ...node,
                  data: { ...node.data, completed: newCompletedState },
                };
              }
              return node;
            })
          );
        }
      } catch (err) {
        soundManager.playError();
      }
    },
    []
  );

  // Goal Tree Construction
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
  const loadCanvas = useCallback(async (boardId: string) => {
    try {
      const res = await fetch(`/api/boards/${boardId}`);
      const data = await res.json();
      if (data && Array.isArray(data.nodes)) {
        const loadedNodes: Node[] = data.nodes.map((n: any) => ({
          id: n.id,
          type: "customCanvasNode",
          position: { x: n.position.x, y: n.position.y },
          data: n.data || {},
          style: n.style || {},
          width: n.width || 220,
          height: n.height || 140,
        }));

        const loadedEdges: Edge[] = (data.edges || []).map((e: any) => ({
          id: e.id,
          source: e.source,
          target: e.target,
          type: "customEdge",
          animated: e.animated !== undefined ? e.animated : true,
          label: e.label || "",
          style: e.style || { stroke: "var(--accent-blue)", strokeWidth: 2 },
        }));

        setBoardNodes(loadedNodes);
        setBoardEdges(loadedEdges);
        setSelectedBoardNodeId(null);
        setSelectedEdgeId(null);
      }
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    if (activeBoardId && activeTab === "whiteboard") {
      loadCanvas(activeBoardId);
    }
  }, [activeBoardId, activeTab, loadCanvas]);



  // Update Mini Checklist on Node
  const handleUpdateChecklist = useCallback((nodeId: string, items: any[]) => {
    setBoardNodes((nds) =>
      nds.map((node) => {
        if (node.id === nodeId) {
          return {
            ...node,
            data: { ...node.data, items },
          };
        }
        return node;
      })
    );
  }, []);

  // Delete Edge Callback
  const handleDeleteEdge = useCallback((edgeId: string) => {
    soundManager.playClick();
    setBoardEdges((eds) => eds.filter((e) => e.id !== edgeId));
    setSelectedEdgeId(null);
  }, []);

  // Connect Nodes Handler
  const onBoardConnect = useCallback(
    (params: Connection) => {
      soundManager.playClick();
      const newEdge: Edge = {
        id: `edge-${params.source}-${params.target}-${Date.now()}`,
        source: params.source,
        target: params.target,
        type: "customEdge",
        animated: true,
        label: "",
        style: { stroke: "var(--accent-blue)", strokeWidth: 2 },
        data: { onDeleteEdge: handleDeleteEdge },
      };
      setBoardEdges((eds) => addEdge(newEdge, eds));
    },
    [handleDeleteEdge, setBoardEdges]
  );

  // Process Board Nodes with Callbacks
  const processedBoardNodes = useMemo(() => {
    return boardNodes.map((n) => ({
      ...n,
      data: {
        ...n.data,
        onToggleTask: handleToggleTask,
        onUpdateChecklist: (items: any[]) => handleUpdateChecklist(n.id, items),
      },
    }));
  }, [boardNodes, handleToggleTask, handleUpdateChecklist]);

  // Process Board Edges with Callbacks
  const processedBoardEdges = useMemo(() => {
    return boardEdges.map((e) => ({
      ...e,
      data: {
        ...e.data,
        onDeleteEdge: handleDeleteEdge,
      },
    }));
  }, [boardEdges, handleDeleteEdge]);

  // Node Creation Helpers
  const createNewNode = (type: string, initialData: any = {}) => {
    const newId = crypto.randomUUID();
    const newNode: Node = {
      id: newId,
      type: "customCanvasNode",
      position: {
        x: 120 + Math.random() * 200,
        y: 120 + Math.random() * 200,
      },
      data: {
        nodeType: type,
        title: initialData.title || type.toUpperCase(),
        content: initialData.content || (type === "note" ? "New sticky note..." : ""),
        bgColor: initialData.bgColor,
        shapeType: initialData.shapeType || "card",
        borderStyle: initialData.borderStyle || "solid",
        fontSize: "md",
        textAlign: "left",
        items: initialData.items || (type === "checklist" ? [{ id: "1", text: "First item", done: false }] : []),
        taskId: initialData.taskId,
        completed: initialData.completed,
        lifeArea: initialData.lifeArea,
        goalId: initialData.goalId,
        progress: initialData.progress,
        codeSnippet: initialData.codeSnippet || (type === "code" ? "const hello = 'world';" : ""),
        imageUrl: initialData.imageUrl,
      },
    };
    setBoardNodes((nds) => [...nds, newNode]);
    setSelectedBoardNodeId(newId);
    setSelectedEdgeId(null);
    soundManager.playClick();
  };

  const handleDuplicateNode = (nodeId: string) => {
    const node = boardNodes.find((n) => n.id === nodeId);
    if (!node) return;
    soundManager.playClick();
    const newId = crypto.randomUUID();
    const duplicatedNode: Node = {
      ...node,
      id: newId,
      position: {
        x: node.position.x + 40,
        y: node.position.y + 40,
      },
    };
    setBoardNodes((nds) => [...nds, duplicatedNode]);
    setSelectedBoardNodeId(newId);
  };

  const handleDeleteNode = (nodeId: string) => {
    soundManager.playClick();
    setBoardNodes((nds) => nds.filter((n) => n.id !== nodeId));
    setBoardEdges((eds) => eds.filter((e) => e.source !== nodeId && e.target !== nodeId));
    setSelectedBoardNodeId(null);
  };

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

  // Save Goal Form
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

  const handleAddLinkTaskNode = () => {
    if (!selectedTaskIdToLink) return;
    const taskObj = tasksList.find((t) => t.id === selectedTaskIdToLink);
    if (!taskObj) return;

    createNewNode("task", {
      title: taskObj.title,
      content: taskObj.title,
      taskId: taskObj.id,
      completed: taskObj.completed,
      lifeArea: taskObj.lifeArea,
    });

    setIsLinkTaskModalOpen(false);
    setSelectedTaskIdToLink(null);
  };

  const handleAddLinkGoalNode = () => {
    if (!selectedGoalIdToLink) return;
    const goalObj = goalsList.find((g) => g.id === selectedGoalIdToLink);
    if (!goalObj) return;

    createNewNode("goal", {
      title: goalObj.title,
      content: goalObj.title,
      goalId: goalObj.id,
      period: goalObj.period,
      progress: 50,
    });

    setIsLinkGoalModalOpen(false);
    setSelectedGoalIdToLink(null);
  };

  // Currently Selected Objects for Inspector
  const selectedBoardNode = useMemo(
    () => boardNodes.find((n) => n.id === selectedBoardNodeId),
    [boardNodes, selectedBoardNodeId]
  );

  const selectedNodeData: Record<string, any> = useMemo(
    () => (selectedBoardNode?.data || {}) as Record<string, any>,
    [selectedBoardNode]
  );

  const selectedBoardEdge = useMemo(
    () => boardEdges.find((e) => e.id === selectedEdgeId),
    [boardEdges, selectedEdgeId]
  );

  const selectedEdgeLabel: string = useMemo(
    () => (typeof selectedBoardEdge?.label === "string" ? selectedBoardEdge.label : ""),
    [selectedBoardEdge]
  );

  const activeBoardObj = boardsList.find((b) => b.id === activeBoardId);

  // Color Swatches for Figma Property Inspector
  const colorPresets = [
    { label: "Yellow Note", color: "#fef08a", textColor: "#1e293b", border: "#eab308" },
    { label: "Coral Sunset", color: "#fecaca", textColor: "#1e293b", border: "#f87171" },
    { label: "Emerald Mint", color: "#a7f3d0", textColor: "#1e293b", border: "#34d399" },
    { label: "Cyan Sky", color: "#bae6fd", textColor: "#1e293b", border: "#38bdf8" },
    { label: "Purple Glow", color: "#e9d5ff", textColor: "#1e293b", border: "#c084fc" },
    { label: "Dark Slate", color: "#1e293b", textColor: "#f8fafc", border: "#475569" },
    { label: "Crimson Glass", color: "rgba(244, 63, 94, 0.25)", textColor: "#ffffff", border: "#f43f5e" },
    { label: "Royal Blue", color: "rgba(59, 130, 246, 0.25)", textColor: "#ffffff", border: "#3b82f6" },
    { label: "Obsidian", color: "#13161c", textColor: "#e2e8f0", border: "#272a31" },
    { label: "Card White", color: "#ffffff", textColor: "#0f172a", border: "#cbd5e1" },
  ];

  return (
    <div style={{ height: "calc(100vh - 110px)", display: "flex", flexDirection: "column" }}>
      {/* Header & Mode Switcher */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.85rem" }}>
        <div>
          <h2 style={{ fontSize: "1.75rem", fontWeight: 900, letterSpacing: "-0.03em" }}>
            Visual Canvas
          </h2>
          <p style={{ color: "var(--text-secondary)", marginTop: "0.15rem", fontSize: "0.9rem" }}>
            Figma-style interactive canvas: custom nodes, link edges, task cards & goal trees
          </p>
        </div>

        {/* Tab Switcher */}
        <div
          style={{
            display: "flex",
            backgroundColor: "var(--bg-card)",
            padding: "0.25rem",
            borderRadius: "12px",
            border: "1px solid var(--border-subtle)",
            gap: "0.25rem",
          }}
        >
          <button
            onClick={() => {
              soundManager.playClick();
              setActiveTab("whiteboard");
            }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              padding: "0.5rem 1rem",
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
            <span>Figma Whiteboard</span>
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              setActiveTab("goals");
            }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              padding: "0.5rem 1rem",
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
        </div>
      </div>

      {/* Main View */}
      {loading ? (
        <div style={{ padding: "3rem 0", textAlign: "center", color: "var(--text-muted)", fontSize: "0.9rem" }}>
          Loading visual canvas...
        </div>
      ) : activeTab === "goals" ? (
        /* TAB 1: GOAL TREE */
        <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.8rem" }}>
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
                padding: "0.5rem 0.9rem",
                borderRadius: "9px",
                fontWeight: 800,
                fontSize: "0.82rem",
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
        /* TAB 2: FIGMA FREEFORM WHITEBOARD */
        <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
          {/* Figma Top Control & Toolbar */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem", flexWrap: "wrap", gap: "0.5rem" }}>
            {/* Board Selector */}
            <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <span style={{ fontSize: "0.78rem", fontWeight: 800, color: "var(--text-muted)" }}>BOARDS:</span>
              {boardsList.map((b) => (
                <button
                  key={b.id}
                  onClick={() => {
                    soundManager.playClick();
                    setActiveBoardId(b.id);
                  }}
                  style={{
                    padding: "0.35rem 0.75rem",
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
                  padding: "0.35rem 0.6rem",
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

            {/* Quick Add Figma Node Toolbar */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.35rem",
                backgroundColor: "var(--bg-card)",
                padding: "0.3rem 0.5rem",
                borderRadius: "10px",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <button
                onClick={() => createNewNode("note")}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.3rem",
                  padding: "0.35rem 0.65rem",
                  borderRadius: "6px",
                  backgroundColor: "#fef08a",
                  color: "#1e293b",
                  fontSize: "0.78rem",
                  fontWeight: 800,
                  border: "none",
                  cursor: "pointer",
                }}
                title="Add Sticky Note"
              >
                <StickyNote size={14} />
                <span>Note</span>
              </button>

              <button
                onClick={() => createNewNode("shape", { shapeType: "card" })}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.3rem",
                  padding: "0.35rem 0.65rem",
                  borderRadius: "6px",
                  backgroundColor: "var(--bg-card-high)",
                  color: "var(--text-primary)",
                  fontSize: "0.78rem",
                  fontWeight: 800,
                  border: "1px solid var(--border-subtle)",
                  cursor: "pointer",
                }}
                title="Add Custom Shape Box"
              >
                <Layers size={14} style={{ color: "var(--accent-blue)" }} />
                <span>Shape</span>
              </button>

              <button
                onClick={() => createNewNode("code")}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.3rem",
                  padding: "0.35rem 0.65rem",
                  borderRadius: "6px",
                  backgroundColor: "var(--bg-card-high)",
                  color: "var(--text-primary)",
                  fontSize: "0.78rem",
                  fontWeight: 800,
                  border: "1px solid var(--border-subtle)",
                  cursor: "pointer",
                }}
                title="Add Code Snippet Node"
              >
                <Code size={14} style={{ color: "#38bdf8" }} />
                <span>Code</span>
              </button>

              <button
                onClick={() => createNewNode("checklist")}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.3rem",
                  padding: "0.35rem 0.65rem",
                  borderRadius: "6px",
                  backgroundColor: "var(--bg-card-high)",
                  color: "var(--text-primary)",
                  fontSize: "0.78rem",
                  fontWeight: 800,
                  border: "1px solid var(--border-subtle)",
                  cursor: "pointer",
                }}
                title="Add Mini Todo Checklist"
              >
                <ListTodo size={14} style={{ color: "#f43f5e" }} />
                <span>Checklist</span>
              </button>

              <button
                onClick={() => {
                  soundManager.playClick();
                  setIsLinkTaskModalOpen(true);
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.3rem",
                  padding: "0.35rem 0.65rem",
                  borderRadius: "6px",
                  backgroundColor: "var(--bg-card-high)",
                  color: "var(--text-primary)",
                  fontSize: "0.78rem",
                  fontWeight: 800,
                  border: "1px solid var(--border-subtle)",
                  cursor: "pointer",
                }}
                title="Link Task Card"
              >
                <CheckSquare size={14} style={{ color: "var(--accent-green)" }} />
                <span>+ Task</span>
              </button>

              <button
                onClick={() => {
                  soundManager.playClick();
                  setIsLinkGoalModalOpen(true);
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.3rem",
                  padding: "0.35rem 0.65rem",
                  borderRadius: "6px",
                  backgroundColor: "var(--bg-card-high)",
                  color: "var(--text-primary)",
                  fontSize: "0.78rem",
                  fontWeight: 800,
                  border: "1px solid var(--border-subtle)",
                  cursor: "pointer",
                }}
                title="Link Goal Card"
              >
                <Target size={14} style={{ color: "#8b5cf6" }} />
                <span>+ Goal</span>
              </button>
            </div>

            {/* Board Save & Delete Actions */}
            <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
              {activeBoardObj && (
                <button
                  onClick={() => setBoardToDelete(activeBoardObj)}
                  style={{
                    padding: "0.4rem 0.6rem",
                    borderRadius: "8px",
                    backgroundColor: "rgba(255, 179, 173, 0.15)",
                    border: "1px solid rgba(255, 179, 173, 0.3)",
                    color: "var(--accent-red)",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.3rem",
                    fontSize: "0.78rem",
                    fontWeight: 700,
                  }}
                  title="Delete current board"
                >
                  <Trash2 size={14} />
                  <span>Delete</span>
                </button>
              )}

              <button
                onClick={handleSaveCanvas}
                disabled={saving || !activeBoardId}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.35rem",
                  backgroundColor: "var(--accent-blue)",
                  color: "#000",
                  padding: "0.45rem 0.9rem",
                  borderRadius: "8px",
                  fontWeight: 800,
                  fontSize: "0.8rem",
                  cursor: saving ? "not-allowed" : "pointer",
                  border: "none",
                }}
              >
                <Save size={14} />
                <span>{saving ? "Saving..." : "Save Canvas"}</span>
              </button>
            </div>
          </div>

          {/* Whiteboard Layout with Canvas & Figma Inspector */}
          <div style={{ flex: 1, display: "flex", gap: "0.75rem", minHeight: 0 }}>
            {/* ReactFlow Interactive Canvas */}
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
                nodes={processedBoardNodes}
                edges={processedBoardEdges}
                nodeTypes={nodeTypes}
                edgeTypes={edgeTypes}
                onNodesChange={onBoardNodesChange}
                onEdgesChange={onBoardEdgesChange}
                onConnect={onBoardConnect}
                onNodeClick={(_, node) => {
                  soundManager.playClick();
                  setSelectedBoardNodeId(node.id);
                  setSelectedEdgeId(null);
                }}
                onEdgeClick={(_, edge) => {
                  soundManager.playClick();
                  setSelectedEdgeId(edge.id);
                  setSelectedBoardNodeId(null);
                }}
                onPaneClick={() => {
                  setSelectedBoardNodeId(null);
                  setSelectedEdgeId(null);
                }}
                fitView
              >
                <Background color="#272a31" gap={20} size={1} />
                <Controls />
                <MiniMap
                  style={{
                    backgroundColor: "var(--bg-card-high)",
                    borderRadius: "8px",
                    border: "1px solid var(--border-subtle)",
                  }}
                  nodeColor="#3b82f6"
                  maskColor="rgba(0,0,0,0.5)"
                />
              </ReactFlow>
            </div>

            {/* FIGMA PROPERTY INSPECTOR PANEL */}
            {selectedBoardNode && (
              <div
                style={{
                  width: "320px",
                  backgroundColor: "var(--bg-card)",
                  borderRadius: "16px",
                  border: "1px solid var(--border-subtle)",
                  padding: "1.1rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "1rem",
                  overflowY: "auto",
                }}
              >
                {/* Inspector Header */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    <Sliders size={16} style={{ color: "var(--accent-blue)" }} />
                    <h3 style={{ fontSize: "0.95rem", fontWeight: 900 }}>Node Inspector</h3>
                  </div>
                  <button
                    onClick={() => setSelectedBoardNodeId(null)}
                    style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer" }}
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* Title & Label */}
                <div>
                  <label style={{ fontSize: "0.72rem", fontWeight: 800, color: "var(--text-muted)", display: "block", marginBottom: "0.3rem" }}>
                    NODE TITLE / LABEL
                  </label>
                  <input
                    type="text"
                    value={selectedNodeData.title || ""}
                    onChange={(e) => {
                      const newTitle = e.target.value;
                      setBoardNodes((nds) =>
                        nds.map((n) =>
                          n.id === selectedBoardNode.id
                            ? { ...n, data: { ...n.data, title: newTitle } }
                            : n
                        )
                      );
                    }}
                    placeholder="Node title..."
                    style={{
                      width: "100%",
                      padding: "0.5rem 0.75rem",
                      borderRadius: "8px",
                      backgroundColor: "var(--bg-primary)",
                      border: "1px solid var(--border-subtle)",
                      color: "var(--text-primary)",
                      fontSize: "0.85rem",
                      fontWeight: 600,
                    }}
                  />
                </div>

                {/* Content / Body Editor */}
                {selectedNodeData.nodeType !== "code" && (
                  <div>
                    <label style={{ fontSize: "0.72rem", fontWeight: 800, color: "var(--text-muted)", display: "block", marginBottom: "0.3rem" }}>
                      CONTENT / DESCRIPTION
                    </label>
                    <textarea
                      rows={3}
                      value={selectedNodeData.content || ""}
                      onChange={(e) => {
                        const newContent = e.target.value;
                        setBoardNodes((nds) =>
                          nds.map((n) =>
                            n.id === selectedBoardNode.id
                              ? { ...n, data: { ...n.data, content: newContent } }
                              : n
                          )
                        );
                      }}
                      placeholder="Type note content..."
                      style={{
                        width: "100%",
                        padding: "0.5rem 0.75rem",
                        borderRadius: "8px",
                        backgroundColor: "var(--bg-primary)",
                        border: "1px solid var(--border-subtle)",
                        color: "var(--text-primary)",
                        fontSize: "0.85rem",
                        resize: "vertical",
                      }}
                    />
                  </div>
                )}

                {/* Code Snippet Editor (for code nodes) */}
                {selectedNodeData.nodeType === "code" && (
                  <div>
                    <label style={{ fontSize: "0.72rem", fontWeight: 800, color: "var(--text-muted)", display: "block", marginBottom: "0.3rem" }}>
                      CODE SNIPPET
                    </label>
                    <textarea
                      rows={4}
                      value={selectedNodeData.codeSnippet || ""}
                      onChange={(e) => {
                        const newCode = e.target.value;
                        setBoardNodes((nds) =>
                          nds.map((n) =>
                            n.id === selectedBoardNode.id
                              ? { ...n, data: { ...n.data, codeSnippet: newCode } }
                              : n
                          )
                        );
                      }}
                      placeholder="// code block..."
                      style={{
                        width: "100%",
                        padding: "0.5rem 0.75rem",
                        borderRadius: "8px",
                        backgroundColor: "#0d1117",
                        border: "1px solid var(--border-subtle)",
                        color: "#38bdf8",
                        fontSize: "0.8rem",
                        fontFamily: "monospace",
                      }}
                    />
                  </div>
                )}

                {/* Node Type Switcher */}
                <div>
                  <label style={{ fontSize: "0.72rem", fontWeight: 800, color: "var(--text-muted)", display: "block", marginBottom: "0.3rem" }}>
                    NODE TYPE
                  </label>
                  <select
                    value={selectedNodeData.nodeType || "note"}
                    onChange={(e) => {
                      const newType = e.target.value;
                      setBoardNodes((nds) =>
                        nds.map((n) =>
                          n.id === selectedBoardNode.id
                            ? { ...n, data: { ...n.data, nodeType: newType } }
                            : n
                        )
                      );
                    }}
                    style={{
                      width: "100%",
                      padding: "0.5rem 0.75rem",
                      borderRadius: "8px",
                      backgroundColor: "var(--bg-primary)",
                      border: "1px solid var(--border-subtle)",
                      color: "var(--text-primary)",
                      fontSize: "0.85rem",
                    }}
                  >
                    <option value="note">📝 Sticky Note</option>
                    <option value="shape">🔳 Custom Shape</option>
                    <option value="task">📋 Task Card</option>
                    <option value="goal">🎯 Goal Card</option>
                    <option value="code">💻 Code Block</option>
                    <option value="checklist">☑️ Mini Checklist</option>
                    <option value="media">🖼️ Media Banner</option>
                  </select>
                </div>

                {/* Shape Selector */}
                <div>
                  <label style={{ fontSize: "0.72rem", fontWeight: 800, color: "var(--text-muted)", display: "block", marginBottom: "0.3rem" }}>
                    SHAPE TYPE
                  </label>
                  <div style={{ display: "flex", gap: "0.3rem" }}>
                    {[
                      { id: "card", label: "Card" },
                      { id: "rectangle", label: "Box" },
                      { id: "pill", label: "Pill" },
                      { id: "circle", label: "Circle" },
                    ].map((st) => (
                      <button
                        key={st.id}
                        onClick={() => {
                          setBoardNodes((nds) =>
                            nds.map((n) =>
                              n.id === selectedBoardNode.id
                                ? { ...n, data: { ...n.data, shapeType: st.id } }
                                : n
                            )
                          );
                        }}
                        style={{
                          flex: 1,
                          padding: "0.4rem",
                          borderRadius: "6px",
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          backgroundColor:
                            selectedNodeData.shapeType === st.id
                              ? "var(--accent-blue)"
                              : "var(--bg-primary)",
                          color:
                            selectedNodeData.shapeType === st.id
                              ? "#000"
                              : "var(--text-secondary)",
                          border: "1px solid var(--border-subtle)",
                          cursor: "pointer",
                        }}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Figma Preset Color Palette */}
                <div>
                  <label style={{ fontSize: "0.72rem", fontWeight: 800, color: "var(--text-muted)", display: "block", marginBottom: "0.35rem" }}>
                    BACKGROUND COLOR PALETTE
                  </label>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "0.4rem" }}>
                    {colorPresets.map((cp, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          setBoardNodes((nds) =>
                            nds.map((n) =>
                              n.id === selectedBoardNode.id
                                ? {
                                    ...n,
                                    data: {
                                      ...n.data,
                                      bgColor: cp.color,
                                      textColor: cp.textColor,
                                      borderColor: cp.border,
                                    },
                                  }
                                : n
                            )
                          );
                        }}
                        title={cp.label}
                        style={{
                          height: "32px",
                          borderRadius: "6px",
                          backgroundColor: cp.color,
                          border: `2px solid ${
                            selectedNodeData.bgColor === cp.color
                              ? "var(--accent-blue)"
                              : cp.border
                          }`,
                          cursor: "pointer",
                          transition: "transform 0.1s ease",
                        }}
                      />
                    ))}
                  </div>
                </div>

                {/* Border Style */}
                <div>
                  <label style={{ fontSize: "0.72rem", fontWeight: 800, color: "var(--text-muted)", display: "block", marginBottom: "0.3rem" }}>
                    BORDER STYLE
                  </label>
                  <div style={{ display: "flex", gap: "0.3rem" }}>
                    {["solid", "dashed", "dotted", "glow"].map((bs) => (
                      <button
                        key={bs}
                        onClick={() => {
                          setBoardNodes((nds) =>
                            nds.map((n) =>
                              n.id === selectedBoardNode.id
                                ? { ...n, data: { ...n.data, borderStyle: bs } }
                                : n
                            )
                          );
                        }}
                        style={{
                          flex: 1,
                          padding: "0.35rem",
                          borderRadius: "6px",
                          fontSize: "0.72rem",
                          fontWeight: 700,
                          textTransform: "capitalize",
                          backgroundColor:
                            selectedNodeData.borderStyle === bs
                              ? "var(--accent-blue)"
                              : "var(--bg-primary)",
                          color:
                            selectedNodeData.borderStyle === bs
                              ? "#000"
                              : "var(--text-secondary)",
                          border: "1px solid var(--border-subtle)",
                          cursor: "pointer",
                        }}
                      >
                        {bs}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Inspector Actions: Duplicate & Delete */}
                <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.5rem" }}>
                  <button
                    onClick={() => handleDuplicateNode(selectedBoardNode.id)}
                    style={{
                      flex: 1,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "0.3rem",
                      padding: "0.55rem",
                      borderRadius: "8px",
                      backgroundColor: "var(--bg-card-high)",
                      border: "1px solid var(--border-subtle)",
                      color: "var(--accent-blue)",
                      fontWeight: 800,
                      fontSize: "0.8rem",
                      cursor: "pointer",
                    }}
                  >
                    <Copy size={14} />
                    <span>Duplicate</span>
                  </button>

                  <button
                    onClick={() => handleDeleteNode(selectedBoardNode.id)}
                    style={{
                      flex: 1,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "0.3rem",
                      padding: "0.55rem",
                      borderRadius: "8px",
                      backgroundColor: "rgba(255, 179, 173, 0.15)",
                      border: "1px solid rgba(255, 179, 173, 0.3)",
                      color: "var(--accent-red)",
                      fontWeight: 800,
                      fontSize: "0.8rem",
                      cursor: "pointer",
                    }}
                  >
                    <Trash2 size={14} />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            )}

            {/* FIGMA EDGE LINK INSPECTOR PANEL */}
            {selectedBoardEdge && !selectedBoardNode && (
              <div
                style={{
                  width: "280px",
                  backgroundColor: "var(--bg-card)",
                  borderRadius: "16px",
                  border: "1px solid var(--border-subtle)",
                  padding: "1.1rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "1rem",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    <Zap size={16} style={{ color: "var(--accent-blue)" }} />
                    <h3 style={{ fontSize: "0.95rem", fontWeight: 900 }}>Link Inspector</h3>
                  </div>
                  <button
                    onClick={() => setSelectedEdgeId(null)}
                    style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer" }}
                  >
                    <X size={16} />
                  </button>
                </div>

                <div>
                  <label style={{ fontSize: "0.72rem", fontWeight: 800, color: "var(--text-muted)", display: "block", marginBottom: "0.3rem" }}>
                    LINK LABEL (e.g. depends on)
                  </label>
                  <input
                    type="text"
                    value={selectedEdgeLabel}
                    onChange={(e) => {
                      const newLabel = e.target.value;
                      setBoardEdges((eds) =>
                        eds.map((edge) =>
                          edge.id === selectedBoardEdge.id
                            ? { ...edge, label: newLabel }
                            : edge
                        )
                      );
                    }}
                    placeholder="e.g. blocks, leads to..."
                    style={{
                      width: "100%",
                      padding: "0.5rem 0.75rem",
                      borderRadius: "8px",
                      backgroundColor: "var(--bg-primary)",
                      border: "1px solid var(--border-subtle)",
                      color: "var(--text-primary)",
                      fontSize: "0.85rem",
                    }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: "0.72rem", fontWeight: 800, color: "var(--text-muted)", display: "block", marginBottom: "0.35rem" }}>
                    LINK STROKE COLOR
                  </label>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "0.4rem" }}>
                    {["#3b82f6", "#10b981", "#8b5cf6", "#f43f5e", "#eab308"].map((c) => (
                      <button
                        key={c}
                        onClick={() => {
                          setBoardEdges((eds) =>
                            eds.map((edge) =>
                              edge.id === selectedBoardEdge.id
                                ? { ...edge, style: { ...edge.style, stroke: c } }
                                : edge
                            )
                          );
                        }}
                        style={{
                          height: "28px",
                          borderRadius: "6px",
                          backgroundColor: c,
                          border: "none",
                          cursor: "pointer",
                        }}
                      />
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => handleDeleteEdge(selectedBoardEdge.id)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "0.4rem",
                    padding: "0.6rem",
                    borderRadius: "8px",
                    backgroundColor: "rgba(255, 179, 173, 0.15)",
                    border: "1px solid rgba(255, 179, 173, 0.3)",
                    color: "var(--accent-red)",
                    fontWeight: 800,
                    fontSize: "0.8rem",
                    cursor: "pointer",
                    marginTop: "0.5rem",
                  }}
                >
                  <Trash2 size={14} />
                  <span>Delete Link</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Goal Details Drawer Modal */}
      {selectedGoalNode && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.5)", zIndex: 999, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ backgroundColor: "var(--bg-card)", borderRadius: "16px", padding: "1.5rem", maxWidth: "480px", width: "100%", border: "1px solid var(--border-subtle)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Sparkles size={18} style={{ color: "var(--accent-blue)" }} />
                <h3 style={{ fontSize: "1.1rem", fontWeight: 900 }}>{selectedGoalNode.title}</h3>
              </div>
              <button onClick={() => setSelectedGoalNode(null)} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer" }}>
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
                onClick={() => setGoalToDelete(selectedGoalNode)}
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
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.5)", zIndex: 999, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ backgroundColor: "var(--bg-card)", borderRadius: "16px", padding: "1.5rem", maxWidth: "420px", width: "100%", border: "1px solid var(--border-subtle)" }}>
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
                  style={{ width: "100%", padding: "0.65rem 0.85rem", borderRadius: "8px", backgroundColor: "var(--bg-primary)", border: "1px solid var(--border-subtle)", color: "var(--text-primary)", fontSize: "0.9rem" }}
                />
              </div>

              <div>
                <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.3rem" }}>
                  Goal Scope / Period
                </label>
                <select
                  value={period}
                  onChange={(e: any) => setPeriod(e.target.value)}
                  style={{ width: "100%", padding: "0.65rem 0.85rem", borderRadius: "8px", backgroundColor: "var(--bg-primary)", border: "1px solid var(--border-subtle)", color: "var(--text-primary)", fontSize: "0.9rem" }}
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
                  style={{ width: "100%", padding: "0.65rem 0.85rem", borderRadius: "8px", backgroundColor: "var(--bg-primary)", border: "1px solid var(--border-subtle)", color: "var(--text-primary)", fontSize: "0.9rem" }}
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
                style={{ width: "100%", padding: "0.75rem", borderRadius: "10px", backgroundColor: "var(--accent-blue)", color: "#000", fontWeight: 800, fontSize: "0.9rem", border: "none", cursor: "pointer", marginTop: "0.5rem" }}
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
                placeholder="Board Name (e.g. Architecture)"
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
            <h3 style={{ fontSize: "1.1rem", fontWeight: 900, marginBottom: "1rem" }}>Link Task Card to Whiteboard</h3>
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

      {/* Modal: Link Goal to Freeform Whiteboard */}
      {isLinkGoalModalOpen && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.5)", zIndex: 999, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ backgroundColor: "var(--bg-card)", borderRadius: "16px", padding: "1.5rem", maxWidth: "420px", width: "100%", border: "1px solid var(--border-subtle)" }}>
            <h3 style={{ fontSize: "1.1rem", fontWeight: 900, marginBottom: "1rem" }}>Link Goal Card to Whiteboard</h3>
            <div style={{ marginBottom: "1rem" }}>
              <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", display: "block", marginBottom: "0.3rem" }}>Select Goal</label>
              <select
                value={selectedGoalIdToLink || ""}
                onChange={(e) => setSelectedGoalIdToLink(e.target.value)}
                style={{ width: "100%", padding: "0.65rem 0.85rem", borderRadius: "8px", backgroundColor: "var(--bg-primary)", border: "1px solid var(--border-subtle)", color: "var(--text-primary)" }}
              >
                <option value="">-- Select a Goal --</option>
                {goalsList.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title} ({g.period})
                  </option>
                ))}
              </select>
            </div>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button type="button" onClick={() => setIsLinkGoalModalOpen(false)} style={{ flex: 1, padding: "0.6rem", borderRadius: "8px", backgroundColor: "var(--bg-card-high)", border: "none", color: "var(--text-secondary)", cursor: "pointer", fontWeight: 700 }}>
                Cancel
              </button>
              <button onClick={handleAddLinkGoalNode} disabled={!selectedGoalIdToLink} style={{ flex: 1, padding: "0.6rem", borderRadius: "8px", backgroundColor: "var(--accent-blue)", border: "none", color: "#000", cursor: "pointer", fontWeight: 800, opacity: selectedGoalIdToLink ? 1 : 0.5 }}>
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
