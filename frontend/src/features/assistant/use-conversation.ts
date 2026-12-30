import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import type { Task } from "@/features/tasks/types";
import { currentUserQuery } from "@/features/users/queries";
import { api, ApiError } from "@/lib/api-client";

/** The limits of POST /chat. */
export const MAX_QUESTION_LENGTH = 500;
const MAX_HISTORY_EXCHANGES = 5;
const MAX_HISTORY_TEXT = 4000;

type Answer = { answer: string; tasks: Task[] };
export type Exchange = Answer & { question: string };

function toHistory(exchanges: Exchange[]) {
  return exchanges.slice(-MAX_HISTORY_EXCHANGES).flatMap(({ question, answer }) => [
    { role: "user", text: question },
    { role: "assistant", text: answer.slice(0, MAX_HISTORY_TEXT) },
  ]);
}

/** Questions and answers. They are kept in memory only, until the user logs out or reloads. */
export function useConversation() {
  const queryClient = useQueryClient();
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const { mutate, reset, variables, isPending, error } = useMutation({
    mutationFn: (question: string) =>
      api.post<Answer>("/chat", { message: question, history: toHistory(exchanges) }),
    onSuccess: (answer, question) =>
      setExchanges((previous) => [...previous, { question, ...answer }]),
    onError: (error) => {
      // Loading the user again sends an expired session to the login page.
      if (error instanceof ApiError && error.status === 401) {
        void queryClient.invalidateQueries(currentUserQuery);
      }
    },
  });

  return {
    exchanges,
    /** The question that has no answer yet, because it is being sent or because it failed. */
    openQuestion: isPending || error ? variables : undefined,
    isPending,
    error,
    ask: mutate,
    clear: () => {
      setExchanges([]);
      reset();
    },
  };
}

export type Conversation = ReturnType<typeof useConversation>;
