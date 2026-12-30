"use client";

import { useQuery } from "@tanstack/react-query";
import { SearchIcon } from "lucide-react";
import { useEffect, useRef } from "react";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { summaryQuery } from "@/features/tasks/queries";
import { StatusIcon } from "@/features/tasks/status";
import { STATUS_LABELS, TASK_STATUSES } from "@/features/tasks/types";
import type { TaskSearch } from "@/features/tasks/use-task-search";
import { usersQuery } from "@/features/users/queries";
import { UserLabel } from "@/features/users/user-avatar";
import { cn } from "@/lib/utils";

const SEARCH_DELAY_MS = 300;
const EVERYONE = "everyone";

type SearchFieldProps = { search: TaskSearch; text: string; onTextChange: (text: string) => void };

function SearchField({ search, text, onTextChange }: SearchFieldProps) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  function handleChange(value: string) {
    onTextChange(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => search.update({ q: value.trim() }), SEARCH_DELAY_MS);
  }

  return (
    <div className="relative min-w-52 flex-1">
      <SearchIcon
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        type="search"
        aria-label="Search tasks"
        placeholder="Search tasks"
        maxLength={200}
        value={text}
        onChange={(event) => handleChange(event.target.value)}
        className="pl-9"
      />
    </div>
  );
}

function StatusFilter({ search }: { search: TaskSearch }) {
  const { data: summary } = useQuery(summaryQuery);
  const options = [
    { status: null, label: "All", count: summary?.counts.total },
    ...TASK_STATUSES.map((status) => ({
      status,
      label: STATUS_LABELS[status],
      count: summary?.counts[status],
    })),
  ];

  return (
    <div
      role="group"
      aria-label="Filter by status"
      className="flex max-w-full gap-0.5 overflow-x-auto rounded-md border border-input bg-card p-0.75"
    >
      {options.map(({ status, label, count }) => {
        const isActive = search.status === status;
        return (
          <button
            key={label}
            type="button"
            aria-pressed={isActive}
            onClick={() => search.update({ status })}
            className={cn(
              "flex h-8 items-center gap-2 rounded-sm px-3 whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isActive
                ? "bg-accent font-semibold text-accent-foreground"
                : "font-medium text-muted-foreground hover:text-foreground",
            )}
          >
            {status && <StatusIcon status={status} />}
            {label}
            <span className="text-[13px] tabular-nums">{count}</span>
          </button>
        );
      })}
    </div>
  );
}

function AssigneeFilter({ search }: { search: TaskSearch }) {
  const { data: users } = useQuery(usersQuery);
  return (
    <Select
      value={search.assigneeId ?? EVERYONE}
      onValueChange={(value) => search.update({ assignee_id: value === EVERYONE ? null : value })}
      disabled={!users}
    >
      <SelectTrigger aria-label="Filter by assignee" className="w-full font-medium sm:w-48">
        <SelectValue placeholder="All assignees" />
      </SelectTrigger>
      <SelectContent align="end">
        <SelectItem value={EVERYONE}>All assignees</SelectItem>
        {users?.map((user) => (
          <SelectItem key={user.id} value={String(user.id)}>
            <UserLabel user={user} />
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function TaskFilters({ search, text, onTextChange }: SearchFieldProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <SearchField search={search} text={text} onTextChange={onTextChange} />
      {!search.isBoard && <StatusFilter search={search} />}
      <AssigneeFilter search={search} />
    </div>
  );
}
