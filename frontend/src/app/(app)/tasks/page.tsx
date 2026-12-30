import type { Metadata } from "next";
import { Suspense } from "react";

import { ClientOnly } from "@/components/client-only";
import { TasksView } from "@/features/tasks/tasks-view";

export const metadata: Metadata = { title: "Tasks" };

export default function TasksPage() {
  return (
    <Suspense>
      <ClientOnly>
        <TasksView />
      </ClientOnly>
    </Suspense>
  );
}
