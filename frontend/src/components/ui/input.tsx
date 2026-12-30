import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export const fieldStyles =
  "w-full min-w-0 rounded-md border border-input bg-card px-3 text-base transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30 disabled:opacity-60 aria-invalid:border-destructive aria-invalid:ring-destructive/20 md:text-sm";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input data-slot="input" className={cn(fieldStyles, "h-10", className)} {...props} />;
}
