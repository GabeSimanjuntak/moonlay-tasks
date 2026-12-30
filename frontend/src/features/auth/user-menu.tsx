"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { LogOutIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { currentUserQuery } from "@/features/users/queries";
import { UserAvatar } from "@/features/users/user-avatar";
import { session } from "@/lib/api-client";

export function UserMenu() {
  const { data: user } = useQuery(currentUserQuery);
  const router = useRouter();
  const logout = useMutation({
    mutationFn: session.end,
    onSuccess: () => router.replace("/login"),
    onError: (error) => toast.error(`Not logged out. ${error.message}`),
  });

  return (
    <div className="flex items-center gap-2.5 lg:pl-2">
      {user && (
        <>
          <UserAvatar user={user} className="size-8 text-xs" />
          <div className="hidden min-w-0 flex-1 lg:block">
            <p className="truncate font-semibold">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          </div>
        </>
      )}
      <Button
        variant="ghost"
        size="icon"
        aria-label="Log out"
        title="Log out"
        disabled={logout.isPending}
        onClick={() => logout.mutate()}
        className="ml-auto text-muted-foreground"
      >
        <LogOutIcon />
      </Button>
    </div>
  );
}
