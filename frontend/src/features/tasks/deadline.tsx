import type { Task } from "@/features/tasks/types";
import { formatDeadline } from "@/lib/dates";
import { cn } from "@/lib/utils";

export function Deadline({ task, className }: { task: Task; className?: string }) {
  const label = formatDeadline(task.deadline);
  return (
    <time
      dateTime={task.deadline}
      className={cn(
        "whitespace-nowrap",
        className,
        task.is_overdue && "font-semibold text-destructive",
        label === "Today" && task.status !== "done" && "font-semibold",
      )}
    >
      {task.is_overdue ? `${label}, overdue` : label}
    </time>
  );
}
