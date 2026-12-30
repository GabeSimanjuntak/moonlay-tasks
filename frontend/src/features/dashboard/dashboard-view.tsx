"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import type { ReactNode } from "react";

import { LoadError } from "@/components/ui/load-error";
import { DashboardSkeleton } from "@/features/dashboard/dashboard-skeleton";
import { Deadline } from "@/features/tasks/deadline";
import { summaryQuery } from "@/features/tasks/queries";
import { StatusIcon, StatusLabel } from "@/features/tasks/status";
import type { DashboardSummary, Task, TaskStatus } from "@/features/tasks/types";
import { UserAvatar, UserLabel } from "@/features/users/user-avatar";

const taskLinkStyles =
  "line-clamp-2 rounded-sm font-medium break-words outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring";

function TaskLink({ task }: { task: Task }) {
  return (
    <Link href={`/tasks?task=${task.id}`} className={taskLinkStyles}>
      {task.title}
    </Link>
  );
}

const STATS: { status: TaskStatus; label: string; bar: string }[] = [
  { status: "todo", label: "Todo", bar: "bg-input" },
  { status: "in_progress", label: "In progress", bar: "bg-status-in-progress" },
  { status: "done", label: "Completed", bar: "bg-status-done" },
];

function Stat({ label, value, icon }: { label: string; value: number; icon?: ReactNode }) {
  return (
    <div className="bg-card px-5 py-5 sm:px-6">
      <dt className="flex items-center gap-2 font-medium text-muted-foreground">
        {icon}
        {label}
      </dt>
      <dd className="mt-1.5 text-[34px] leading-tight font-bold tracking-tight tabular-nums">
        {value}
      </dd>
    </div>
  );
}

function TaskStats({ counts }: { counts: DashboardSummary["counts"] }) {
  return (
    <section aria-label="Task counts" className="overflow-hidden rounded-lg border bg-card">
      <dl className="grid grid-cols-2 gap-px bg-border lg:grid-cols-4">
        <Stat label="Total tasks" value={counts.total} />
        {STATS.map(({ status, label }) => (
          <Stat
            key={status}
            label={label}
            value={counts[status]}
            icon={<StatusIcon status={status} />}
          />
        ))}
      </dl>
      <div aria-hidden="true" className="flex h-1.5 gap-0.5 border-t bg-card">
        {STATS.map(({ status, bar }) => (
          <span key={status} className={bar} style={{ flexGrow: counts[status] }} />
        ))}
      </div>
    </section>
  );
}

function Panel({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-base font-bold">{title}</h2>
        {action}
      </div>
      <div className="overflow-hidden rounded-lg border bg-card">{children}</div>
    </section>
  );
}

function PanelMessage({ children }: { children: ReactNode }) {
  return <p className="px-5 py-10 text-center text-muted-foreground">{children}</p>;
}

function UpcomingDeadlines({ tasks }: { tasks: Task[] }) {
  if (tasks.length === 0) return <PanelMessage>No open tasks.</PanelMessage>;
  return (
    <ul className="divide-y">
      {tasks.map((task) => (
        <li key={task.id} className="flex min-h-14 items-center gap-3 px-5 py-2.5">
          <div className="min-w-0 flex-1">
            <TaskLink task={task} />
            <Deadline task={task} className="text-[13px] text-muted-foreground" />
          </div>
          <UserAvatar user={task.assignee} />
          <span className="sr-only">{task.assignee.name}</span>
        </li>
      ))}
    </ul>
  );
}

function RecentTasks({ tasks }: { tasks: Task[] }) {
  if (tasks.length === 0) return <PanelMessage>New tasks will appear here.</PanelMessage>;
  return (
    <ul className="divide-y">
      {tasks.map((task) => (
        <li
          key={task.id}
          className="grid min-h-14 grid-cols-[minmax(0,1fr)_7.5rem] items-center gap-3 px-5 py-2.5 sm:grid-cols-[minmax(0,1fr)_7.5rem_10rem]"
        >
          <TaskLink task={task} />
          <StatusLabel status={task.status} />
          <span className="hidden sm:block">
            <UserLabel user={task.assignee} />
          </span>
        </li>
      ))}
    </ul>
  );
}

export function DashboardView() {
  const { data, error, refetch } = useQuery(summaryQuery);

  if (!data) {
    return error ? <LoadError error={error} onRetry={() => refetch()} /> : <DashboardSkeleton />;
  }
  return (
    <>
      <TaskStats counts={data.counts} />
      <div className="grid items-start gap-7 xl:grid-cols-[2fr_3fr]">
        <Panel title="Upcoming deadlines">
          <UpcomingDeadlines tasks={data.upcoming_deadlines} />
        </Panel>
        <Panel
          title="Recent tasks"
          action={
            <Link href="/tasks" className="font-semibold text-ring hover:underline">
              View all tasks
            </Link>
          }
        >
          <RecentTasks tasks={data.recent_tasks} />
        </Panel>
      </div>
    </>
  );
}
