"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { LoadError } from "@/components/ui/load-error";
import { DeleteTaskDialog } from "@/features/tasks/delete-task-dialog";
import { NewTaskButton } from "@/features/tasks/new-task-button";
import { taskListQuery } from "@/features/tasks/queries";
import { TaskDetailDialog } from "@/features/tasks/task-detail-dialog";
import { TaskBoard } from "@/features/tasks/task-board";
import { TaskFilters } from "@/features/tasks/task-filters";
import { TaskFormDialog } from "@/features/tasks/task-form-dialog";
import { TaskTable } from "@/features/tasks/task-table";
import type { Task, TaskPage } from "@/features/tasks/types";
import { BOARD_LIMIT, type TaskSearch, useTaskSearch } from "@/features/tasks/use-task-search";
import { ViewSwitch } from "@/features/tasks/view-switch";

function EmptyState({ isFiltered, onClear }: { isFiltered: boolean; onClear: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-lg border bg-card px-6 py-14 text-center">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-bold">{isFiltered ? "No matching tasks" : "No tasks yet"}</h2>
        <p className="text-muted-foreground">
          {isFiltered
            ? "Try another search or remove the filters."
            : "Create the first task and choose who is responsible."}
        </p>
      </div>
      {isFiltered ? (
        <Button variant="outline" onClick={onClear}>
          Clear filters
        </Button>
      ) : (
        <NewTaskButton />
      )}
    </div>
  );
}

function Pagination({ data, search }: { data: TaskPage; search: TaskSearch }) {
  const { total, page, page_size: pageSize } = data;
  const pageCount = Math.ceil(total / pageSize);
  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-[13px] text-muted-foreground" aria-live="polite">
        {pageCount > 1 ? `Showing ${first} to ${last} of ${total} tasks` : null}
        {pageCount === 1 ? `Showing ${total} ${total === 1 ? "task" : "tasks"}` : null}
        {!search.sort && ", open tasks first"}
      </p>
      {pageCount > 1 && (
        <nav aria-label="Pages" className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => search.update({ page: String(page - 1) })}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= pageCount}
            onClick={() => search.update({ page: String(page + 1) })}
          >
            Next
          </Button>
        </nav>
      )}
    </div>
  );
}

export function TasksView() {
  const search = useTaskSearch();
  const { data, error, refetch, isPlaceholderData } = useQuery(taskListQuery(search.apiSearch));
  const [editing, setEditing] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);
  // What is typed in the search field. The URL follows after a short pause.
  const [searchText, setSearchText] = useState(search.q);

  // Deleting the last task on the last page leaves that page empty, so go back one page.
  const lastPage = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : null;
  const isPastLastPage = !isPlaceholderData && lastPage !== null && search.page > lastPage;
  const { update } = search;
  useEffect(() => {
    if (isPastLastPage) update({ page: String(lastPage) });
  }, [isPastLastPage, lastPage, update]);

  const openDetail = (task: Task) => search.update({ task: String(task.id) });
  const closeDetail = () => search.update({ task: null });

  function startDelete(task: Task) {
    // Close the detail first, or it would try to load the task that was just deleted.
    closeDetail();
    setDeleting(task);
  }

  function clearFilters() {
    search.update({ q: null, status: null, assignee_id: null });
    setSearchText("");
  }

  function renderList() {
    if (error && !data) return <LoadError error={error} onRetry={() => refetch()} />;
    if (data?.total === 0) {
      return <EmptyState isFiltered={search.isFiltered} onClear={clearFilters} />;
    }
    if (search.isBoard) {
      return (
        <>
          <TaskBoard tasks={data?.items} onOpen={openDetail} />
          {data && data.total > BOARD_LIMIT && (
            <p className="text-[13px] text-muted-foreground">
              Showing {BOARD_LIMIT} of {data.total} tasks. Search or filter to see the others.
            </p>
          )}
        </>
      );
    }
    return (
      <>
        <TaskTable
          tasks={data?.items}
          search={search}
          onOpen={openDetail}
          onEdit={setEditing}
          onDelete={startDelete}
        />
        {data && <Pagination data={data} search={search} />}
      </>
    );
  }

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[26px] leading-tight font-bold tracking-tight">Tasks</h1>
        <div className="flex flex-wrap items-center gap-3">
          <ViewSwitch search={search} />
          <NewTaskButton />
        </div>
      </header>
      <TaskFilters search={search} text={searchText} onTextChange={setSearchText} />
      {renderList()}

      {search.openTaskId !== null && !editing && !deleting && (
        <TaskDetailDialog
          taskId={search.openTaskId}
          onClose={closeDetail}
          onEdit={setEditing}
          onDelete={startDelete}
        />
      )}
      {editing && <TaskFormDialog task={editing} onClose={() => setEditing(null)} />}
      {deleting && <DeleteTaskDialog task={deleting} onClose={() => setDeleting(null)} />}
    </>
  );
}
