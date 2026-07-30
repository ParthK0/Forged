export interface TaskRecord {
  id: string;
  parentTaskId: string | null;
  title: string;
  lifeArea: string;
  type: string;
  taskScope: string; // yearly | monthly | daily
  yearScope: string | null; // 3rd-year | 4th-year
  deadlineType: string | null; // by | on
  monthScope: string | null; // YYYY-MM
  dueDate: string | null;
  scheduledTime: string | null;
  estimatedDuration: number | null;
  recurrence: any | null;
  goalId: string | null;
  streakCount: number;
  bestStreak: number;
  completed: boolean;
  sortOrder: number;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface TaskTreeNode extends TaskRecord {
  children: TaskTreeNode[];
  totalChildrenCount: number;
  completedChildrenCount: number;
  progressPercentage: number;
}

/**
  Builds a tree structure from a flat array of tasks.
 */
export function buildTaskTree(tasks: TaskRecord[]): TaskTreeNode[] {
  const nodeMap = new Map<string, TaskTreeNode>();

  // 1. Initialize all nodes
  tasks.forEach((task) => {
    nodeMap.set(task.id, {
      ...task,
      children: [],
      totalChildrenCount: 0,
      completedChildrenCount: 0,
      progressPercentage: 0,
    });
  });

  const roots: TaskTreeNode[] = [];

  // 2. Build parent-child relationships
  nodeMap.forEach((node) => {
    if (node.parentTaskId && nodeMap.has(node.parentTaskId)) {
      const parentNode = nodeMap.get(node.parentTaskId)!;
      parentNode.children.push(node);
    } else {
      roots.push(node);
    }
  });

  // 3. Compute rollup progress recursively
  function calculateRollup(node: TaskTreeNode): { total: number; completed: number } {
    if (node.children.length === 0) {
      return {
        total: 1,
        completed: node.completed ? 1 : 0,
      };
    }

    let childTotal = 0;
    let childCompleted = 0;

    node.children.forEach((child) => {
      const res = calculateRollup(child);
      childTotal += res.total;
      childCompleted += res.completed;
    });

    node.totalChildrenCount = node.children.length;
    node.completedChildrenCount = node.children.filter((c) => c.completed).length;
    node.progressPercentage =
      childTotal > 0 ? Math.round((childCompleted / childTotal) * 100) : node.completed ? 100 : 0;

    return { total: childTotal, completed: childCompleted };
  }

  roots.forEach((root) => calculateRollup(root));

  return roots;
}
