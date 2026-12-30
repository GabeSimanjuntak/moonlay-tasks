"use client";

import { type ReactNode, useEffect, useRef } from "react";

import { ErrorAlert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { SidePanelContent } from "@/components/ui/side-panel";
import { AnswerText } from "@/features/assistant/answer-text";
import { QuestionForm } from "@/features/assistant/question-form";
import type { Conversation } from "@/features/assistant/use-conversation";
import { StatusIcon } from "@/features/tasks/status";

const EXAMPLES = [
  "Which tasks are not done yet?",
  "How many tasks are done?",
  "Which tasks are due today?",
  "Who has the most open tasks?",
];

function Examples({ onAsk }: { onAsk: (question: string) => void }) {
  return (
    <div className="mt-auto flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-xl font-bold tracking-tight">What do you want to know?</h3>
        <p className="text-muted-foreground">
          Ask in your own words, in English or Indonesian. Answers come from the tasks in this app.
        </p>
      </div>
      <ul className="flex flex-col items-start gap-2">
        {EXAMPLES.map((example) => (
          <li key={example}>
            <Button variant="outline" className="font-medium" onClick={() => onAsk(example)}>
              {example}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Question({ children }: { children: ReactNode }) {
  return (
    <p className="ml-auto max-w-[85%] rounded-lg bg-accent px-3.5 py-2.5 break-words whitespace-pre-line text-accent-foreground">
      <span className="sr-only">You asked: </span>
      {children}
    </p>
  );
}

type AssistantPanelProps = {
  conversation: Conversation;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function AssistantPanel({ conversation, open, onOpenChange }: AssistantPanelProps) {
  const { exchanges, openQuestion, isPending, error, ask, clear } = conversation;
  const isEmpty = exchanges.length === 0 && openQuestion === undefined;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <SidePanelContent
        title="Assistant"
        aria-describedby={undefined}
        actions={
          !isEmpty && (
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground"
              disabled={isPending}
              onClick={clear}
            >
              Clear chat
            </Button>
          )
        }
      >
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 py-5">
          {isEmpty && <Examples onAsk={ask} />}
          <div role="log" aria-label="Conversation" className="flex flex-col gap-5">
            {exchanges.map((exchange, index) => (
              <div key={index} className="flex flex-col gap-3">
                <Question>{exchange.question}</Question>
                <p className="leading-relaxed break-words whitespace-pre-line">
                  <AnswerText
                    text={exchange.answer}
                    tasks={exchange.tasks}
                    onOpenTask={() => onOpenChange(false)}
                  />
                </p>
              </div>
            ))}
            {openQuestion !== undefined && (
              <div className="flex flex-col gap-3">
                <Question>{openQuestion}</Question>
                {error ? (
                  <ErrorAlert className="flex flex-col items-start gap-2.5">
                    {error.message}
                    <Button variant="outline" size="sm" onClick={() => ask(openQuestion)}>
                      Try again
                    </Button>
                  </ErrorAlert>
                ) : (
                  <p className="flex items-center gap-2 text-muted-foreground">
                    <span className="animate-spin">
                      <StatusIcon status="in_progress" />
                    </span>
                    Checking the tasks…
                  </p>
                )}
              </div>
            )}
          </div>
          <ScrollTarget key={`${exchanges.length} ${openQuestion} ${error}`} />
        </div>
        <div className="flex flex-col gap-2 border-t px-5 pt-4 pb-3">
          <QuestionForm isPending={isPending} onAsk={ask} />
          <p className="text-xs text-muted-foreground">
            Answers are written by Gemini and can contain mistakes.
          </p>
        </div>
      </SidePanelContent>
    </Dialog>
  );
}

/** Scrolls into view when it is mounted. A new key mounts it again. */
function ScrollTarget() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // The braces matter: Chrome returns a promise here, and React would call it as a cleanup.
    ref.current?.scrollIntoView({ block: "end" });
  }, []);
  return <div ref={ref} />;
}
