"use client";

import { Columns3Icon, ListIcon } from "lucide-react";

import type { TaskSearch } from "@/features/tasks/use-task-search";
import { cn } from "@/lib/utils";

export function ViewSwitch({ search }: { search: TaskSearch }) {
  const options = [
    { label: "Table", icon: ListIcon, isActive: !search.isBoard, view: null },
    { label: "Board", icon: Columns3Icon, isActive: search.isBoard, view: "board" },
  ];
  return (
    <div
      role="group"
      aria-label="View"
      className="flex gap-0.5 rounded-md border border-input bg-card p-0.75"
    >
      {options.map(({ label, icon: Icon, isActive, view }) => (
        <button
          key={label}
          type="button"
          aria-pressed={isActive}
          onClick={() => search.update({ view, status: null, sort: null, order: null })}
          className={cn(
            "flex h-8 items-center gap-2 rounded-sm px-3 outline-none focus-visible:ring-2 focus-visible:ring-ring",
            isActive
              ? "bg-accent font-semibold text-accent-foreground"
              : "font-medium text-muted-foreground hover:text-foreground",
          )}
        >
          <Icon className="size-4" aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  );
}
