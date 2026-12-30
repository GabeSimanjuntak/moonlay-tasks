"use client";

import { useQuery } from "@tanstack/react-query";
import { LayoutDashboardIcon, ListChecksIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Logo } from "@/components/layout/logo";
import { Assistant } from "@/features/assistant/assistant";
import { UserMenu } from "@/features/auth/user-menu";
import { summaryQuery } from "@/features/tasks/queries";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboardIcon },
  { href: "/tasks", label: "Tasks", icon: ListChecksIcon },
];

const itemStyles =
  "flex h-10 flex-auto items-center gap-2.5 rounded-md px-3 outline-none focus-visible:ring-2 focus-visible:ring-ring lg:h-11 lg:flex-none";

const inactiveStyles = "font-medium text-muted-foreground hover:bg-muted hover:text-foreground";

/** A sidebar on wide screens and a bar at the top on small ones. */
export function AppSidebar() {
  const pathname = usePathname();
  const { data: summary } = useQuery(summaryQuery);

  return (
    <aside className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b bg-card px-4 py-3 lg:sticky lg:top-0 lg:h-dvh lg:w-65 lg:shrink-0 lg:flex-col lg:flex-nowrap lg:items-stretch lg:gap-7 lg:border-r lg:border-b-0 lg:px-3.5 lg:pt-6 lg:pb-4">
      <Logo className="lg:px-2.5" />
      <nav aria-label="Main" className="order-last flex w-full gap-1 lg:order-none lg:flex-col">
        {LINKS.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                itemStyles,
                isActive ? "bg-accent font-semibold text-accent-foreground" : inactiveStyles,
              )}
            >
              <Icon className="size-4.5" aria-hidden="true" />
              {label}
              {href === "/tasks" && summary && (
                <span className="ml-auto text-[13px] tabular-nums">
                  {summary.counts.total}
                  <span className="sr-only"> in total</span>
                </span>
              )}
            </Link>
          );
        })}
        <Assistant className={cn(itemStyles, inactiveStyles)} />
      </nav>
      <div className="ml-auto lg:mt-auto lg:ml-0 lg:border-t lg:pt-3.5">
        <UserMenu />
      </div>
    </aside>
  );
}
