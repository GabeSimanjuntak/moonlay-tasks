"use client";

import { PlusIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { TaskFormDialog } from "@/features/tasks/task-form-dialog";

export function NewTaskButton() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setIsOpen(true)}>
        <PlusIcon />
        New task
      </Button>
      {isOpen && <TaskFormDialog onClose={() => setIsOpen(false)} />}
    </>
  );
}
