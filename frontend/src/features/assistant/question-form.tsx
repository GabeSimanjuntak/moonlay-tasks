import { ArrowUpIcon } from "lucide-react";
import { type KeyboardEvent, type SubmitEvent, useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MAX_QUESTION_LENGTH } from "@/features/assistant/use-conversation";

type QuestionFormProps = { isPending: boolean; onAsk: (question: string) => void };

export function QuestionForm({ isPending, onAsk }: QuestionFormProps) {
  const [text, setText] = useState("");
  const question = text.trim();

  function submit(event: SubmitEvent | KeyboardEvent) {
    event.preventDefault();
    if (!question || isPending) return;
    onAsk(question);
    setText("");
  }

  return (
    <form onSubmit={submit} className="relative">
      <Textarea
        aria-label="Your question"
        placeholder="Ask about tasks, deadlines or people"
        value={text}
        maxLength={MAX_QUESTION_LENGTH}
        autoFocus
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          // While an input method is composing, Enter confirms the word instead.
          const isSend = event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing;
          if (isSend) submit(event);
        }}
        className="max-h-40 min-h-22 resize-none pr-13"
      />
      <Button
        type="submit"
        size="icon"
        aria-label="Send"
        disabled={!question || isPending}
        className="absolute right-2 bottom-2"
      >
        <ArrowUpIcon />
      </Button>
    </form>
  );
}
