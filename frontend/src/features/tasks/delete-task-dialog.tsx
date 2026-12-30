"use client";

import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { useDeleteTask } from "@/features/tasks/queries";
import type { Task } from "@/features/tasks/types";

export function DeleteTaskDialog({ task, onClose }: { task: Task; onClose: () => void }) {
  const deleteTask = useDeleteTask();

  function handleDelete() {
    deleteTask.mutate(task.id, {
      onSuccess: () => toast.success("Task deleted"),
      onError: (error) => toast.error(`Task not deleted. ${error.message}`),
      onSettled: onClose,
    });
  }

  return (
    <AlertDialog open onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <div className="flex flex-col gap-2">
          <AlertDialogTitle>Delete this task?</AlertDialogTitle>
          <AlertDialogDescription>
            “{task.title}” will be removed for everyone. This cannot be undone.
          </AlertDialogDescription>
        </div>
        <DialogFooter>
          <AlertDialogCancel asChild>
            <Button variant="outline">Cancel</Button>
          </AlertDialogCancel>
          <Button variant="destructive" onClick={handleDelete} disabled={deleteTask.isPending}>
            {deleteTask.isPending ? "Deleting…" : "Delete task"}
          </Button>
        </DialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
