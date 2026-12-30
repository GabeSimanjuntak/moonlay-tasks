import type { User } from "@/features/users/queries";
import { cn } from "@/lib/utils";

const COLORS = [
  "bg-[#dce6fb] text-[#1e3a8a]",
  "bg-[#fbe3d6] text-[#8a3412]",
  "bg-[#ddf0e3] text-[#14532d]",
  "bg-[#efe0f7] text-[#5b21b6]",
  "bg-[#e5e8ee] text-[#334155]",
];

function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  const last = words.length > 1 ? words.at(-1) : "";
  return `${words[0]?.[0] ?? ""}${last?.[0] ?? ""}`.toUpperCase();
}

export function UserAvatar({ user, className }: { user: User; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-6.5 shrink-0 items-center justify-center rounded-full text-[10.5px] font-bold",
        COLORS[(user.id - 1) % COLORS.length],
        className,
      )}
    >
      {initials(user.name)}
    </span>
  );
}

export function UserLabel({ user }: { user: User }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <UserAvatar user={user} />
      <span className="truncate">{user.name}</span>
    </span>
  );
}
