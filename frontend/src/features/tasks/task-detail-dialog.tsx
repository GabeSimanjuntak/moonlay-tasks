"use client";

import { useQuery } from "@tanstack/react-query";
import { Trash2Icon } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { taskQuery } from "@/features/tasks/queries";
import { StatusSelect } from "@/features/tasks/status";
import type { Task } from "@/features/tasks/types";
import { UserLabel } from "@/features/users/user-avatar";
import { formatLongDate, formatTimestamp } from "@/lib/dates";
import { cn } from "@/lib/utils";

function Property({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid min-h-11 grid-cols-[6.5rem_minmax(0,1fr)] items-center">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}

type TaskDetailDialogProps = {
  taskId: number;
  onClose: () => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
};

export function TaskDetailDialog({ taskId, onClose, onEdit, onDelete }: TaskDetailDialogProps) {
  const { data: task, error } = useQuery(taskQuery(taskId));

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-describedby={undefined}>
        {task ? (
          <>
            <div className="flex flex-col gap-2.5">
              <DialogTitle>{task.title}</DialogTitle>
              {task.description && (
                <p className="text-[15px] leading-relaxed break-words whitespace-pre-line text-foreground/85">
                  {task.description}
                </p>
              )}
            </div>
            <dl className="border-y py-2">
              <Property label="Status">
                <StatusSelect task={task} />
              </Property>
              <Property label="Assignee">
                <UserLabel user={task.assignee} />
              </Property>
              <Property label="Deadline">
                <span className={cn(task.is_overdue && "font-semibold text-destructive")}>
                  {formatLongDate(task.deadline)}
                  {task.is_overdue && ", overdue"}
                </span>
              </Property>
              <Property label="Created">
                {formatTimestamp(task.created_at)} by {task.created_by.name}
              </Property>
              <Property label="Updated">{formatTimestamp(task.updated_at)}</Property>
            </dl>
            <DialogFooter className="justify-between">
              <Button
                variant="destructive-ghost"
                className="-ml-3 px-3"
                onClick={() => onDelete(task)}
              >
                <Trash2Icon />
                Delete task
              </Button>
              <Button onClick={() => onEdit(task)}>Edit task</Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogTitle>{error ? "Task not available" : "Loading task…"}</DialogTitle>
            {error ? (
              <p>{error.message}</p>
            ) : (
              <div className="flex flex-col gap-3">
                <Skeleton className="h-5 w-4/5" />
                <Skeleton className="h-44" />
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
