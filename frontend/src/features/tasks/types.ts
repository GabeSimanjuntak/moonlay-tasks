import type { User } from "@/features/users/queries";

export const TASK_STATUSES = ["todo", "in_progress", "done"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "Todo",
  in_progress: "In progress",
  done: "Done",
};

export type Task = {
  id: number;
  title: string;
  description: string;
  status: TaskStatus;
  /** YYYY-MM-DD */
  deadline: string;
  is_overdue: boolean;
  assignee: User;
  created_by: User;
  created_at: string;
  updated_at: string;
};

export type TaskInput = Pick<Task, "title" | "description" | "status" | "deadline"> & {
  assignee_id: number;
};

export type TaskPage = { items: Task[]; total: number; page: number; page_size: number };

export type DashboardSummary = {
  counts: { total: number } & Record<TaskStatus, number>;
  upcoming_deadlines: Task[];
  recent_tasks: Task[];
};
