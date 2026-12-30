"use client";

import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { useChangeStatus, usePendingStatus } from "@/features/tasks/queries";
import { STATUS_LABELS, type Task, TASK_STATUSES, type TaskStatus } from "@/features/tasks/types";
import { cn } from "@/lib/utils";

/** Status drawn as a moon phase, so it can be read without relying on color. */
export function StatusIcon({ status }: { status: TaskStatus }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className="size-4 shrink-0" aria-hidden="true">
      {status === "todo" && (
        <circle cx="8" cy="8" r="6.5" strokeWidth="1.6" className="stroke-status-todo" />
      )}
      {status === "in_progress" && (
        <>
          <circle cx="8" cy="8" r="6.5" strokeWidth="1.6" className="stroke-status-in-progress" />
          <path d="M8 3.5a4.5 4.5 0 0 1 0 9z" className="fill-status-in-progress" />
        </>
      )}
      {status === "done" && (
        <>
          <circle cx="8" cy="8" r="7.25" className="fill-status-done" />
          <path
            d="M5 8.2l2.1 2.1L11 6.2"
            stroke="#fff"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  );
}

export function StatusLabel({ status }: { status: TaskStatus }) {
  return (
    <span className="flex items-center gap-2 whitespace-nowrap">
      <StatusIcon status={status} />
      {STATUS_LABELS[status]}
    </span>
  );
}

export function StatusOptions() {
  return TASK_STATUSES.map((status) => (
    <SelectItem key={status} value={status}>
      <StatusLabel status={status} />
    </SelectItem>
  ));
}

type StatusSelectProps = {
  task: Task;
  /** Show only the icon when the surrounding container is narrow. */
  compact?: boolean;
};

/** Changes the status of a task as soon as an option is picked. */
export function StatusSelect({ task, compact = false }: StatusSelectProps) {
  const changeStatus = useChangeStatus();
  const pendingStatus = usePendingStatus(task.id);
  const status = pendingStatus ?? task.status;

  return (
    <Select
      value={status}
      onValueChange={(next: TaskStatus) => changeStatus.mutate({ taskId: task.id, status: next })}
      disabled={pendingStatus !== undefined}
    >
      <SelectTrigger
        aria-label={`Status of ${task.title}: ${STATUS_LABELS[status]}`}
        className="h-8 w-auto rounded-full px-2.5 text-[13px] font-medium"
      >
        <span className="flex items-center gap-2">
          <StatusIcon status={status} />
          <span className={cn(compact && "hidden @lg:inline")}>{STATUS_LABELS[status]}</span>
        </span>
      </SelectTrigger>
      <SelectContent>
        <StatusOptions />
      </SelectContent>
    </Select>
  );
}
