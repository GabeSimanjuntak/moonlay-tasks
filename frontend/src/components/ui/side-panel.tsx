"use client";

import { XIcon } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { overlayStyles } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type SidePanelContentProps = ComponentProps<typeof DialogPrimitive.Content> & {
  title: string;
  /** Buttons next to the close button. */
  actions?: ReactNode;
};

/** A dialog that slides in from the right and is as high as the window. Use it inside Dialog. */
export function SidePanelContent({
  title,
  actions,
  className,
  children,
  ...props
}: SidePanelContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className={overlayStyles} />
      <DialogPrimitive.Content
        className={cn(
          "fixed inset-y-0 right-0 z-50 flex w-full max-w-110 flex-col bg-card shadow-2xl outline-none data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right data-[state=open]:animate-in data-[state=open]:slide-in-from-right",
          className,
        )}
        {...props}
      >
        <header className="flex h-16 shrink-0 items-center gap-1 border-b pr-3 pl-5">
          <DialogPrimitive.Title className="mr-auto text-base font-bold">
            {title}
          </DialogPrimitive.Title>
          {actions}
          <DialogPrimitive.Close asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Close"
              className="text-muted-foreground"
            >
              <XIcon />
            </Button>
          </DialogPrimitive.Close>
        </header>
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
