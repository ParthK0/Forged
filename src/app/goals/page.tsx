"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState, useMemo, useCallback } from "react";
import {
  ReactFlow,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  Node,
  Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  Target,
  Plus,
  X,
  CheckCircle2,
  Calendar,
  Sparkles,
} from "lucide-react";
import { soundManager } from "@/lib/sounds";
import { GoalRecord, buildGoalHierarchy, getAutoLayoutedElements, GoalTreeNode } from "@/lib/goals";
import { TaskRecord } from "@/lib/task-tree";

export default function GoalsPage() {
  const [goalsList, setGoalsList] = useState<GoalRecord[]>([]);
  const [tasksList, setTasksList] = useState<TaskRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedGoalNode, setSelectedGoalNode] = useState<GoalTreeNode | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [goalTitle, setGoalTitle] = useState("");
  const [period, setPeriod] = useState<"weekly" | "monthly" | "yearly">("monthly");
  const [parentGoalId, setParentGoalId] = useState<string | null>(null);

  const [nodes, setNodes, onNodesChange] = useNodesState<any>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<any>([]);

  const loadData = async () => {
    try {
      const [goalsRes, tasksRes] = await Promise.all([
        fetch("/api/goals").then((r) => r.json()),
        fetch("/api/tasks").then((r) => r.json()),
      ]);

      if (Array.isArray(goalsRes)) setGoalsList(goalsRes);
      if (Array.isArray(tasksRes)) setTasksList(tasksRes);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const goalTree = useMemo(() => {
    return buildGoalHierarchy(goalsList, tasksList);
  }, [goalsList, tasksList]);

  // Construct ReactFlow nodes and edges from Goal Hierarchy
  useEffect(() => {
    if (goalsList.length === 0) return;

    const rawNodes: Node[] = [];
    const rawEdges: Edge[] = [];

    const tree = buildGoalHierarchy(goalsList, tasksList);

    function traverse(node: GoalTreeNode) {
      const colorMap = {
        yearly: "#8b5cf6",
        monthly: "#3b82f6",
        weekly: "#10b981",
      };

      rawNodes.push({
        id: node.id,
        data: { label: `${node.title} (${node.progressPercentage}%)`, goalData: node },
        position: { x: 0, y: 0 },
        style: {
          background: "var(--bg-card)",
          color: "var(--text-primary)",
          border: `2px solid ${colorMap[node.period] || "var(--accent-primary)"}`,
          borderRadius: "10px",
          padding: "10px 14px",
          fontSize: "13px",
          fontWeight: 600,
          boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
          width: 220,
        },
      });

      node.children.forEach((child) => {
        rawEdges.push({
          id: `e-${node.id}-${child.id}`,
          source: node.id,
          target: child.id,
          animated: true,
          style: { stroke: colorMap[node.period], strokeWidth: 2 },
        });
        traverse(child);
      });
    }

    tree.forEach(traverse);

    const { nodes: layoutedNodes, edges: layoutedEdges } = getAutoLayoutedElements(
      rawNodes,
      rawEdges
    );

    setNodes(layoutedNodes);
    setEdges(layoutedEdges);
  }, [goalsList, tasksList, setNodes, setEdges]);

  const onNodeClick = useCallback(
    (_: any, node: Node) => {
      soundManager.playClick();
      const goalData = node.data.goalData as GoalTreeNode;
      setSelectedGoalNode(goalData);
      if (goalData.progressPercentage === 100) {
        soundManager.playAchievement();
      }
    },
    []
  );

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;

    soundManager.playClick();
    try {
      const res = await fetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: goalTitle.trim(),
          period,
          parentGoalId: parentGoalId || null,
        }),
      });

      if (res.ok) {
        setGoalTitle("");
        setIsModalOpen(false);
        loadData();
      }
    } catch (err) {
      soundManager.playError();
    }
  };

  const handleToggleTask = async (taskId: string) => {
    try {
      const res = await fetch("/api/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId }),
      });
      if (res.ok) {
        soundManager.playCompletion();
        loadData();
      }
    } catch (err) {
      soundManager.playError();
    }
  };

  return (
    <div style={{ height: "calc(100vh - 120px)", display: "flex", flexDirection: "column" }}>
      {/* Header Banner */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "1rem",
        }}
      >
        <div>
          <h2 style={{ fontSize: "1.75rem", fontWeight: 700 }}>Visual Goals Roadmap</h2>
          <p style={{ color: "var(--text-secondary)", marginTop: "0.25rem" }}>
            Auto-laid-out tree laddering Yearly → Monthly → Weekly → Today's Tasks
          </p>
        </div>

        <button
          onClick={() => {
            soundManager.playWhoosh();
            setIsModalOpen(true);
          }}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            backgroundColor: "var(--accent-primary)",
            color: "#fff",
            padding: "0.6rem 1.25rem",
            borderRadius: "8px",
            fontWeight: 600,
          }}
        >
          <Plus size={18} />
          <span>New Goal</span>
        </button>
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
        {nodes.length === 0 ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              height: "100%",
              color: "var(--text-muted)",
            }}
          >
            <Target size={48} style={{ opacity: 0.3, marginBottom: "1rem" }} />
            <h3>No goals created yet</h3>
            <p style={{ marginTop: "0.5rem" }}>Click "New Goal" to construct your roadmap tree!</p>
          </div>
        ) : (
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={onNodeClick}
            fitView
          >
            <Background color="#374151" gap={16} />
            <Controls />
          </ReactFlow>
        )}

        {/* Side Popover for Selected Goal Node */}
        {selectedGoalNode && (
          <div
            style={{
              position: "absolute",
              top: 16,
              right: 16,
              width: "340px",
              backgroundColor: "var(--bg-secondary)",
              border: "1px solid var(--border-color)",
              borderRadius: "12px",
              padding: "1.25rem",
              boxShadow: "0 10px 25px rgba(0, 0, 0, 0.5)",
              zIndex: 50,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <span className="badge" style={{ backgroundColor: "rgba(99, 102, 241, 0.2)", color: "var(--accent-primary)" }}>
                {selectedGoalNode.period.toUpperCase()} GOAL
              </span>
              <button onClick={() => setSelectedGoalNode(null)} style={{ color: "var(--text-secondary)" }}>
                <X size={18} />
              </button>
            </div>

            <h3 style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: "0.5rem" }}>
              {selectedGoalNode.title}
            </h3>

            {/* Progress Bar */}
            <div style={{ marginBottom: "1.25rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", color: "var(--text-secondary)", marginBottom: "0.25rem" }}>
                <span>Goal Progress</span>
                <span style={{ fontWeight: 700, color: "var(--text-primary)" }}>
                  {selectedGoalNode.progressPercentage}%
                </span>
              </div>
              <div style={{ width: "100%", height: "8px", backgroundColor: "var(--bg-primary)", borderRadius: "4px", overflow: "hidden" }}>
                <div
                  style={{
                    width: `${selectedGoalNode.progressPercentage}%`,
                    height: "100%",
                    backgroundColor:
                      selectedGoalNode.progressPercentage === 100
                        ? "var(--accent-success)"
                        : "var(--accent-primary)",
                  }}
                />
              </div>
            </div>

            {/* Linked Tasks */}
            <h4 style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.5rem" }}>
              Linked Tasks & Subtasks ({selectedGoalNode.linkedTasks.length})
            </h4>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", maxHeight: "200px", overflowY: "auto" }}>
              {selectedGoalNode.linkedTasks.length === 0 ? (
                <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                  No tasks linked directly to this goal. Link tasks on Today view!
                </div>
              ) : (
                selectedGoalNode.linkedTasks.map((task) => (
                  <div
                    key={task.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.5rem",
                      padding: "0.4rem 0.6rem",
                      borderRadius: "6px",
                      backgroundColor: "var(--bg-primary)",
                      fontSize: "0.8rem",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={task.completed}
                      onChange={() => handleToggleTask(task.id)}
                    />
                    <span style={{ textDecoration: task.completed ? "line-through" : "none" }}>
                      {task.title}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Goal Creation Modal */}
      {isModalOpen && (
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
              <h3 style={{ fontSize: "1.1rem", fontWeight: 600 }}>Create Goal</h3>
              <button onClick={() => setIsModalOpen(false)} style={{ color: "var(--text-secondary)" }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateGoal} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <label style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginBottom: "0.35rem", display: "block" }}>
                  Goal Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Master Full-Stack Architecture"
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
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

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                <div>
                  <label style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginBottom: "0.35rem", display: "block" }}>
                    Period
                  </label>
                  <select
                    value={period}
                    onChange={(e: any) => setPeriod(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "0.6rem",
                      borderRadius: "6px",
                      border: "1px solid var(--border-color)",
                      backgroundColor: "var(--bg-primary)",
                      color: "var(--text-primary)",
                    }}
                  >
                    <option value="yearly">Yearly</option>
                    <option value="monthly">Monthly</option>
                    <option value="weekly">Weekly</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginBottom: "0.35rem", display: "block" }}>
                    Parent Goal
                  </label>
                  <select
                    value={parentGoalId || ""}
                    onChange={(e) => setParentGoalId(e.target.value || null)}
                    style={{
                      width: "100%",
                      padding: "0.6rem",
                      borderRadius: "6px",
                      border: "1px solid var(--border-color)",
                      backgroundColor: "var(--bg-primary)",
                      color: "var(--text-primary)",
                    }}
                  >
                    <option value="">None (Top Goal)</option>
                    {goalsList.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem", marginTop: "0.5rem" }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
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
                  Create Goal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
