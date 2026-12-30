"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { ErrorAlert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useSaveTask } from "@/features/tasks/queries";
import { StatusOptions } from "@/features/tasks/status";
import { type Task, TASK_STATUSES } from "@/features/tasks/types";
import { usersQuery } from "@/features/users/queries";
import { UserLabel } from "@/features/users/user-avatar";
import { ApiError } from "@/lib/api-client";
import { todayIso } from "@/lib/dates";

// The same rules as the backend, which checks them again.
const taskSchema = z.object({
  title: z.string().trim().min(1, "Enter a title").max(200, "Use at most 200 characters"),
  description: z.string().trim().max(5000, "Use at most 5000 characters"),
  status: z.enum(TASK_STATUSES),
  deadline: z.iso.date("Choose a deadline"),
  assignee_id: z.string().min(1, "Choose an assignee"),
});

const newTaskSchema = taskSchema.extend({
  deadline: taskSchema.shape.deadline.refine((value) => value >= todayIso(), {
    error: "Deadline cannot be in the past",
  }),
});

type TaskFormValues = z.infer<typeof taskSchema>;

const FIELD_NAMES = Object.keys(taskSchema.shape) as (keyof TaskFormValues)[];

type TaskFormProps = {
  /** The task to edit. Leave it out to create a new one. */
  task?: Task;
  onClose: () => void;
};

function TaskForm({ task, onClose }: TaskFormProps) {
  const users = useQuery(usersQuery);
  const saveTask = useSaveTask(task?.id);
  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(task ? taskSchema : newTaskSchema),
    defaultValues: {
      title: task?.title ?? "",
      description: task?.description ?? "",
      status: task?.status ?? "todo",
      deadline: task?.deadline ?? "",
      assignee_id: task ? String(task.assignee.id) : "",
    },
  });

  async function onSubmit(values: TaskFormValues) {
    try {
      await saveTask.mutateAsync({ ...values, assignee_id: Number(values.assignee_id) });
      toast.success(task ? "Changes saved" : "Task created");
      onClose();
    } catch (error) {
      const fields = error instanceof ApiError ? error.fields : {};
      for (const name of FIELD_NAMES) {
        if (fields[name]) setError(name, { message: fields[name] });
      }
      setError("root", { message: error instanceof Error ? error.message : "Try again." });
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4.5">
      {errors.root && <ErrorAlert>{errors.root.message}</ErrorAlert>}

      <FormField id="title" label="Title" error={errors.title?.message}>
        {(field) => <Input {...field} {...register("title")} autoComplete="off" />}
      </FormField>

      <FormField id="description" label="Description" error={errors.description?.message}>
        {(field) => <Textarea {...field} {...register("description")} />}
      </FormField>

      <div className="grid gap-4.5 sm:grid-cols-2">
        <FormField id="status" label="Status" error={errors.status?.message}>
          {(field) => (
            <Controller
              control={control}
              name="status"
              render={({ field: { value, onChange } }) => (
                <Select value={value} onValueChange={onChange}>
                  <SelectTrigger {...field}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <StatusOptions />
                  </SelectContent>
                </Select>
              )}
            />
          )}
        </FormField>

        <FormField id="deadline" label="Deadline" error={errors.deadline?.message}>
          {(field) => (
            <Input
              {...field}
              {...register("deadline")}
              type="date"
              min={task ? undefined : todayIso()}
            />
          )}
        </FormField>
      </div>

      <FormField
        id="assignee"
        label="Assignee"
        error={
          errors.assignee_id?.message ?? (users.error ? "Users could not be loaded" : undefined)
        }
      >
        {(field) => (
          <Controller
            control={control}
            name="assignee_id"
            render={({ field: { value, onChange, ref } }) => (
              <Select value={value} onValueChange={onChange} disabled={!users.data}>
                <SelectTrigger {...field} ref={ref}>
                  <SelectValue
                    placeholder={users.isPending ? "Loading users…" : "Choose an assignee"}
                  />
                </SelectTrigger>
                <SelectContent>
                  {users.data?.map((user) => (
                    <SelectItem key={user.id} value={String(user.id)}>
                      <UserLabel user={user} />
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        )}
      </FormField>

      <DialogFooter className="mt-1">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving…" : task ? "Save changes" : "Create task"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function TaskFormDialog({ task, onClose }: TaskFormProps) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>{task ? "Edit task" : "New task"}</DialogTitle>
        <TaskForm task={task} onClose={onClose} />
      </DialogContent>
    </Dialog>
  );
}
