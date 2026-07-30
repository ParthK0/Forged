"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { TaskRecord, TaskTreeNode, buildTaskTree } from "@/lib/task-tree";

interface ForgedDataContextType {
  tasks: TaskRecord[];
  taskTree: TaskTreeNode[];
  scoreData: {
    score: number;
    bestStreak: number;
    badge?: { label: string; color: string; bgColor: string; icon: string };
  };
  loading: boolean;
  refreshData: () => Promise<void>;
}

const ForgedDataContext = createContext<ForgedDataContextType>({
  tasks: [],
  taskTree: [],
  scoreData: { score: 0, bestStreak: 0 },
  loading: true,
  refreshData: async () => {},
});

export function ForgedDataProvider({ children }: { children: React.ReactNode }) {
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [scoreData, setScoreData] = useState<{
    score: number;
    bestStreak: number;
    badge?: { label: string; color: string; bgColor: string; icon: string };
  }>({ score: 0, bestStreak: 0 });
  const [loading, setLoading] = useState(true);

  const refreshData = useCallback(async () => {
    try {
      const [tasksRes, scoreRes] = await Promise.all([
        fetch("/api/tasks"),
        fetch("/api/score"),
      ]);
      const tasksJson = await tasksRes.json();
      const scoreJson = await scoreRes.json();

      if (Array.isArray(tasksJson)) setTasks(tasksJson);
      if (scoreJson && typeof scoreJson.score === "number") setScoreData(scoreJson);
    } catch (err) {
      console.error("Error refreshing Forged data:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const taskTree = React.useMemo(() => buildTaskTree(tasks), [tasks]);

  return (
    <ForgedDataContext.Provider value={{ tasks, taskTree, scoreData, loading, refreshData }}>
      {children}
    </ForgedDataContext.Provider>
  );
}

export function useForgedData() {
  return useContext(ForgedDataContext);
}
