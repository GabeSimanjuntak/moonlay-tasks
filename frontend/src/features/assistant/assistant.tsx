"use client";

import { MessageCircleQuestionMarkIcon } from "lucide-react";
import { useState } from "react";

import { AssistantPanel } from "@/features/assistant/assistant-panel";
import { useConversation } from "@/features/assistant/use-conversation";

/** The button that opens the assistant. It keeps the conversation while the panel is closed. */
export function Assistant({ className }: { className?: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const conversation = useConversation();

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
        className={className}
      >
        <MessageCircleQuestionMarkIcon className="size-4.5" aria-hidden="true" />
        Assistant
      </button>
      <AssistantPanel conversation={conversation} open={isOpen} onOpenChange={setIsOpen} />
    </>
  );
}
