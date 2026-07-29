import dagre from "@dagrejs/dagre";
import { TaskRecord } from "./task-tree";

export interface GoalRecord {
  id: string;
  title: string;
  period: "weekly" | "monthly" | "yearly";
  parentGoalId: string | null;
  startDate: string | null;
  endDate: string | null;
  createdAt: string | Date;
}

export interface GoalTreeNode extends GoalRecord {
  children: GoalTreeNode[];
  linkedTasks: TaskRecord[];
  progressPercentage: number;
}

/**
 * Calculates hierarchical goal progress:
 * - Weekly Goal = % of linked tasks (including subtasks) completed
 * - Monthly Goal = average % of its weekly sub-goals
 * - Yearly Goal = average % of its monthly sub-goals
 */
export function buildGoalHierarchy(
  goalsList: GoalRecord[],
  tasksList: TaskRecord[]
): GoalTreeNode[] {
  const goalMap = new Map<string, GoalTreeNode>();

  goalsList.forEach((g) => {
    // Linked tasks for this goal
    const linked = tasksList.filter((t) => t.goalId === g.id);
    goalMap.set(g.id, {
      ...g,
      children: [],
      linkedTasks: linked,
      progressPercentage: 0,
    });
  });

  const roots: GoalTreeNode[] = [];

  goalMap.forEach((node) => {
    if (node.parentGoalId && goalMap.has(node.parentGoalId)) {
      goalMap.get(node.parentGoalId)!.children.push(node);
    } else {
      roots.push(node);
    }
  });

  function computeProgress(node: GoalTreeNode): number {
    if (node.children.length === 0) {
      if (node.linkedTasks.length === 0) return 0;
      const done = node.linkedTasks.filter((t) => t.completed).length;
      node.progressPercentage = Math.round((done / node.linkedTasks.length) * 100);
      return node.progressPercentage;
    }

    let sum = 0;
    node.children.forEach((child) => {
      sum += computeProgress(child);
    });

    node.progressPercentage = Math.round(sum / node.children.length);
    return node.progressPercentage;
  }

  roots.forEach(computeProgress);
  return roots;
}

/**
 * Uses Dagre graph library to compute clean tree layout positions (X, Y) for ReactFlow canvas
 */
export function getAutoLayoutedElements(
  nodes: any[],
  edges: any[],
  direction = "TB"
) {
  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));
  dagreGraph.setGraph({ rankdir: direction, ranksep: 80, nodesep: 50 });

  const nodeWidth = 220;
  const nodeHeight = 90;

  nodes.forEach((node) => {
    dagreGraph.setNode(node.id, { width: nodeWidth, height: nodeHeight });
  });

  edges.forEach((edge) => {
    dagreGraph.setEdge(edge.source, edge.target);
  });

  dagre.layout(dagreGraph);

  const layoutedNodes = nodes.map((node) => {
    const nodeWithPosition = dagreGraph.node(node.id);
    return {
      ...node,
      targetPosition: "top",
      sourcePosition: "bottom",
      position: {
        x: nodeWithPosition.x - nodeWidth / 2,
        y: nodeWithPosition.y - nodeHeight / 2,
      },
    };
  });

  return { nodes: layoutedNodes, edges };
}
