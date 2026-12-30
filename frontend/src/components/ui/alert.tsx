import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export function ErrorAlert({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      role="alert"
      className={cn(
        "rounded-md bg-destructive-subtle px-3.5 py-2.5 font-medium text-destructive",
        className,
      )}
      {...props}
    />
  );
}
