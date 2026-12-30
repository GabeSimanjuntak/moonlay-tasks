import {
  keepPreviousData,
  type QueryClient,
  queryOptions,
  useMutation,
  useMutationState,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";

import type {
  DashboardSummary,
  Task,
  TaskInput,
  TaskPage,
  TaskStatus,
} from "@/features/tasks/types";
import { api } from "@/lib/api-client";

// Every key starts with "tasks", so one invalidation refreshes lists, details and counts.
const ALL_TASKS = ["tasks"] as const;

export const taskListQuery = (search: string) =>
  queryOptions({
    queryKey: [...ALL_TASKS, "list", search],
    queryFn: () => api.get<TaskPage>(`/tasks?${search}`),
    placeholderData: keepPreviousData,
  });

export const taskQuery = (id: number) =>
  queryOptions({
    queryKey: [...ALL_TASKS, "detail", id],
    queryFn: () => api.get<Task>(`/tasks/${id}`),
  });

export const summaryQuery = queryOptions({
  queryKey: [...ALL_TASKS, "summary"],
  queryFn: () => api.get<DashboardSummary>("/dashboard/summary"),
});

function refreshTasks(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: ALL_TASKS });
}

/** Create a task, or replace the one with the given id. */
export function useSaveTask(taskId?: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: TaskInput) =>
      taskId === undefined
        ? api.post<Task>("/tasks", input)
        : api.put<Task>(`/tasks/${taskId}`, input),
    // Also after an error: the task may have been deleted by someone else.
    onSettled: () => refreshTasks(queryClient),
  });
}

type StatusChange = { taskId: number; status: TaskStatus };

const CHANGE_STATUS = ["change-status"] as const;

export function useChangeStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: CHANGE_STATUS,
    mutationFn: ({ taskId, status }: StatusChange) =>
      api.patch<Task>(`/tasks/${taskId}/status`, { status }),
    onError: (error) => toast.error(`Status not changed. ${error.message}`),
    onSettled: () => refreshTasks(queryClient),
  });
}

/**
 * New statuses that are still being saved, by task id. Showing these makes a change visible
 * at once. If saving fails, the entry disappears and the stored status is shown again.
 */
export function usePendingStatuses(): Map<number, TaskStatus> {
  const changes = useMutationState({
    filters: { mutationKey: CHANGE_STATUS, status: "pending" },
    select: (mutation) => mutation.state.variables as StatusChange,
  });
  return new Map(changes.map(({ taskId, status }) => [taskId, status]));
}

export function usePendingStatus(taskId: number): TaskStatus | undefined {
  return usePendingStatuses().get(taskId);
}

export function useDeleteTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (taskId: number) => api.delete(`/tasks/${taskId}`),
    onSettled: (_data, _error, taskId) => {
      queryClient.removeQueries({ queryKey: taskQuery(taskId).queryKey });
      return refreshTasks(queryClient);
    },
  });
}
