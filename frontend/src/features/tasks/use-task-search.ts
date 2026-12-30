"use client";

import { useSearchParams } from "next/navigation";

import { TASK_STATUSES, type TaskStatus } from "@/features/tasks/types";

/** The most tasks the API returns at once. */
export const BOARD_LIMIT = 100;

export type SortColumn = "title" | "status" | "deadline";

const FILTER_KEYS = ["q", "status", "assignee_id", "sort", "order", "page"] as const;

type SearchKey = (typeof FILTER_KEYS)[number] | "task" | "view";

/**
 * Change the query string. This uses the History API, which Next.js keeps in sync with
 * useSearchParams, because it takes effect at once. With router.replace, two quick
 * changes on a slow connection could overwrite each other.
 */
function updateSearch(changes: Partial<Record<SearchKey, string | null>>) {
  const url = new URL(window.location.href);
  // Another filter or order starts again from the first page.
  if (!("task" in changes)) url.searchParams.delete("page");
  for (const [key, value] of Object.entries(changes)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  window.history.replaceState(null, "", url);
}

/**
 * Filters, sorting, page and the open task live in the URL, so a view can be
 * reloaded, shared and reached with the browser's back button.
 */
export function useTaskSearch() {
  const params = useSearchParams();

  const filters = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const value = params.get(key);
    if (value) filters.set(key, value);
  }

  // The board has a column for each status, so it leaves out the status filter and sorting.
  const boardFilters = new URLSearchParams({ page_size: String(BOARD_LIMIT) });
  for (const key of ["q", "assignee_id"]) {
    const value = params.get(key);
    if (value) boardFilters.set(key, value);
  }

  const status = params.get("status");
  const taskId = Number(params.get("task"));

  const isBoard = params.get("view") === "board";

  return {
    isBoard,
    q: params.get("q") ?? "",
    status: TASK_STATUSES.includes(status as TaskStatus) ? (status as TaskStatus) : null,
    assigneeId: params.get("assignee_id"),
    sort: params.get("sort"),
    order: params.get("order") === "desc" ? ("desc" as const) : ("asc" as const),
    page: Math.max(1, Number(params.get("page")) || 1),
    openTaskId: Number.isInteger(taskId) && taskId > 0 ? taskId : null,
    isFiltered: ["q", "status", "assignee_id"].some((key) => params.get(key)),
    /** Query string for GET /tasks. */
    apiSearch: (isBoard ? boardFilters : filters).toString(),
    update: updateSearch,
  };
}

export type TaskSearch = ReturnType<typeof useTaskSearch>;
