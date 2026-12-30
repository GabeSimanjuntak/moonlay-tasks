"use client";

import {
  DndContext,
  type DragEndEvent,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { useState } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { Deadline } from "@/features/tasks/deadline";
import { useChangeStatus, usePendingStatuses } from "@/features/tasks/queries";
import { StatusIcon, StatusSelect } from "@/features/tasks/status";
import { STATUS_LABELS, type Task, TASK_STATUSES, type TaskStatus } from "@/features/tasks/types";
import { UserAvatar } from "@/features/users/user-avatar";
import { cn } from "@/lib/utils";

type CardProps = { task: Task; onOpen: (task: Task) => void };

function CardContent({ task, onOpen }: CardProps) {
  return (
    <>
      <button
        type="button"
        onClick={() => onOpen(task)}
        className="line-clamp-3 rounded-sm text-left font-semibold break-words outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
      >
        {task.title}
      </button>
      {task.description && (
        <p className="line-clamp-2 text-[13px] break-words text-muted-foreground">
          {task.description}
        </p>
      )}
      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[13px]">
        <StatusSelect task={task} compact />
        <Deadline task={task} className="text-muted-foreground" />
        <span className="ml-auto" title={task.assignee.name}>
          <UserAvatar user={task.assignee} />
          <span className="sr-only">{task.assignee.name}</span>
        </span>
      </div>
    </>
  );
}

const cardStyles =
  "flex cursor-grab flex-col items-start gap-1.5 rounded-lg border bg-card p-3.5 [&>div]:w-full";

/**
 * Cards move by mouse or touch. The status menu on each card does the same for people
 * who use a keyboard or a screen reader.
 */
function TaskCard({ task, onOpen }: CardProps) {
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: task.id });
  return (
    <li
      ref={setNodeRef}
      {...listeners}
      className={cn(cardStyles, "hover:border-input", isDragging && "opacity-40")}
    >
      <CardContent task={task} onOpen={onOpen} />
    </li>
  );
}

type ColumnProps = {
  status: TaskStatus;
  tasks: Task[] | undefined;
  onOpen: (task: Task) => void;
};

function BoardColumn({ status, tasks, onOpen }: ColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const headingId = `column-${status}`;
  return (
    <section
      ref={setNodeRef}
      aria-labelledby={headingId}
      className={cn(
        "flex min-h-48 w-72 shrink-0 flex-col gap-2.5 rounded-xl bg-muted p-3 ring-ring transition-shadow md:w-auto md:min-w-0 md:flex-1 md:shrink",
        isOver && "ring-2 ring-inset",
      )}
    >
      <h2 id={headingId} className="flex items-center gap-2 px-1 py-0.5 font-semibold">
        <StatusIcon status={status} />
        {STATUS_LABELS[status]}
        {tasks && (
          <span className="ml-auto font-medium text-muted-foreground tabular-nums">
            {tasks.length}
          </span>
        )}
      </h2>
      {!tasks && <Skeleton className="h-28 bg-card" />}
      {tasks?.length === 0 && (
        <p className="px-1 py-6 text-center text-[13px] text-muted-foreground">No tasks</p>
      )}
      {tasks && tasks.length > 0 && (
        <ul className="flex flex-col gap-2.5">
          {tasks.map((task) => (
            <TaskCard key={task.id} task={task} onOpen={onOpen} />
          ))}
        </ul>
      )}
    </section>
  );
}

type TaskBoardProps = {
  /** Undefined while the tasks load. */
  tasks: Task[] | undefined;
  onOpen: (task: Task) => void;
};

export function TaskBoard({ tasks, onOpen }: TaskBoardProps) {
  const [draggedId, setDraggedId] = useState<number | null>(null);
  const pendingStatuses = usePendingStatuses();
  const changeStatus = useChangeStatus();
  const sensors = useSensors(
    // A short distance or delay keeps clicks and scrolling apart from dragging.
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
  );

  const currentStatus = (task: Task) => pendingStatuses.get(task.id) ?? task.status;
  const draggedTask = tasks?.find((task) => task.id === draggedId);

  function handleDragEnd({ active, over }: DragEndEvent) {
    setDraggedId(null);
    const task = tasks?.find(({ id }) => id === active.id);
    const status = over?.id as TaskStatus | undefined;
    if (task && status && status !== currentStatus(task)) {
      changeStatus.mutate({ taskId: task.id, status });
    }
  }

  return (
    <DndContext
      id="task-board"
      sensors={sensors}
      onDragStart={({ active }) => setDraggedId(Number(active.id))}
      onDragCancel={() => setDraggedId(null)}
      onDragEnd={handleDragEnd}
    >
      <div className="relative -mx-4 flex items-start gap-3.5 overflow-x-auto px-4 pb-2 sm:-mx-8 sm:px-8 md:mx-0 md:px-0">
        {TASK_STATUSES.map((status) => (
          <BoardColumn
            key={status}
            status={status}
            tasks={tasks?.filter((task) => currentStatus(task) === status)}
            onOpen={onOpen}
          />
        ))}
      </div>
      <DragOverlay dropAnimation={null}>
        {draggedTask && (
          <div className={cn(cardStyles, "cursor-grabbing shadow-xl")}>
            <CardContent task={draggedTask} onOpen={onOpen} />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
