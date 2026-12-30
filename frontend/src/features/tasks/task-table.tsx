"use client";

import { ArrowDownIcon, ArrowUpIcon, EllipsisIcon, PencilIcon, Trash2Icon } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { Deadline } from "@/features/tasks/deadline";
import { StatusSelect } from "@/features/tasks/status";
import type { Task } from "@/features/tasks/types";
import type { SortColumn, TaskSearch } from "@/features/tasks/use-task-search";
import { UserAvatar, UserLabel } from "@/features/users/user-avatar";
import { cn } from "@/lib/utils";

const cell = "border-t px-4 py-2.5 align-middle";
const headerCell = "px-4 py-3 text-left text-[13px] font-medium text-muted-foreground";
// Sized by the table's own width: next to the sidebar, a tablet has little room.
const wideOnly = "hidden @min-[50rem]:table-cell";

type SortableHeaderProps = {
  column: SortColumn;
  search: TaskSearch;
  className?: string;
  children: ReactNode;
};

/** Click once for ascending, twice for descending, three times for the default order. */
function SortableHeader({ column, search, className, children }: SortableHeaderProps) {
  const isActive = search.sort === column;
  const isDescending = isActive && search.order === "desc";
  const Arrow = isDescending ? ArrowDownIcon : ArrowUpIcon;

  function handleClick() {
    if (!isActive) search.update({ sort: column, order: null });
    else if (!isDescending) search.update({ order: "desc" });
    else search.update({ sort: null, order: null });
  }

  return (
    <th
      scope="col"
      aria-sort={isActive ? (isDescending ? "descending" : "ascending") : undefined}
      className={cn(headerCell, className)}
    >
      <button
        type="button"
        onClick={handleClick}
        className={cn(
          "group -mx-1 flex items-center gap-1 rounded-sm px-1 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
          isActive && "font-semibold text-foreground",
        )}
      >
        {children}
        <Arrow
          aria-hidden="true"
          className={cn(
            "size-3.5",
            !isActive && "opacity-0 group-hover:opacity-60 group-focus-visible:opacity-60",
          )}
        />
      </button>
    </th>
  );
}

type TaskTableProps = {
  /** Undefined while the first page loads. */
  tasks: Task[] | undefined;
  search: TaskSearch;
  onOpen: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
};

export function TaskTable({ tasks, search, onOpen, onEdit, onDelete }: TaskTableProps) {
  return (
    <div className="@container overflow-hidden rounded-lg border bg-card">
      <table className="w-full table-fixed border-separate border-spacing-0">
        <thead>
          <tr>
            <SortableHeader column="title" search={search}>
              Task
            </SortableHeader>
            <SortableHeader column="status" search={search} className="w-22 @lg:w-41">
              Status
            </SortableHeader>
            <th scope="col" className={cn(headerCell, wideOnly, "w-46")}>
              Assignee
            </th>
            <SortableHeader column="deadline" search={search} className={cn(wideOnly, "w-46")}>
              Deadline
            </SortableHeader>
            <th scope="col" className={cn(headerCell, "w-14 px-2")}>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody aria-busy={!tasks}>
          {!tasks &&
            Array.from({ length: 6 }, (_, index) => (
              <tr key={index}>
                <td colSpan={5} className={cell}>
                  <Skeleton className="h-8" />
                </td>
              </tr>
            ))}
          {tasks?.map((task) => (
            <tr key={task.id} className="hover:bg-muted/40">
              <td className={cell}>
                <button
                  type="button"
                  onClick={() => onOpen(task)}
                  className="line-clamp-2 rounded-sm text-left font-medium break-words outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {task.title}
                </button>
                <span className="mt-1 flex items-center gap-2 text-[13px] text-muted-foreground @min-[50rem]:hidden">
                  <UserAvatar user={task.assignee} className="size-5 text-[9px]" />
                  <span className="sr-only">{task.assignee.name}</span>
                  <Deadline task={task} />
                </span>
              </td>
              <td className={cell}>
                <StatusSelect task={task} compact />
              </td>
              <td className={cn(cell, wideOnly)}>
                <UserLabel user={task.assignee} />
              </td>
              <td className={cn(cell, wideOnly)}>
                <Deadline task={task} />
              </td>
              <td className={cn(cell, "px-2 text-right")}>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" aria-label={`Actions for ${task.title}`}>
                      <EllipsisIcon />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem onSelect={() => onEdit(task)}>
                      <PencilIcon />
                      Edit
                    </DropdownMenuItem>
                    <DropdownMenuItem destructive onSelect={() => onDelete(task)}>
                      <Trash2Icon />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
