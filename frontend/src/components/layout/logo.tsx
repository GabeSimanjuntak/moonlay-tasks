import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5 text-base font-bold tracking-tight", className)}>
      <svg viewBox="0 0 24 24" className="size-6 shrink-0" aria-hidden="true">
        <circle cx="12" cy="12" r="11" className="fill-primary" />
        <path d="M12 5a7 7 0 0 1 0 14z" fill="#fff" />
      </svg>
      Moonlay Tasks
    </span>
  );
}
