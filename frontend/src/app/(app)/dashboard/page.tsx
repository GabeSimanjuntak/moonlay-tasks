import type { Metadata } from "next";
import { connection } from "next/server";

import { ClientOnly } from "@/components/client-only";
import { DashboardSkeleton } from "@/features/dashboard/dashboard-skeleton";
import { DashboardView } from "@/features/dashboard/dashboard-view";
import { NewTaskButton } from "@/features/tasks/new-task-button";
import { formatToday } from "@/lib/dates";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  // Render on each visit. A prebuilt page would keep the date of the build.
  await connection();
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] leading-tight font-bold tracking-tight">Dashboard</h1>
          <p className="mt-1 text-muted-foreground">{formatToday()}</p>
        </div>
        <NewTaskButton />
      </header>
      <ClientOnly fallback={<DashboardSkeleton />}>
        <DashboardView />
      </ClientOnly>
    </>
  );
}
