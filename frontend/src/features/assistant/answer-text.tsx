import Link from "next/link";

import type { Task } from "@/features/tasks/types";

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

type AnswerTextProps = { text: string; tasks: Task[]; onOpenTask: () => void };

/** The answer, with a link on every task title. */
export function AnswerText({ text, tasks, onOpenTask }: AnswerTextProps) {
  const tasksByTitle = Map.groupBy(tasks, (task) => task.title.toLowerCase());
  if (tasksByTitle.size === 0) return text;

  // Longest first, so "Fix login page" is not matched as "Fix login".
  const titles = [...tasksByTitle.keys()].sort((a, b) => b.length - a.length).map(escapeRegExp);
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}])(${titles.join("|")})(?![\\p{L}\\p{N}])`, "giu");

  // Splitting on a group puts the matched titles at the odd positions.
  return text.split(pattern).map((part, index) => {
    const matches = index % 2 === 1 ? tasksByTitle.get(part.toLowerCase()) : undefined;
    // Two tasks can share a title. Then it is unclear which one is meant, so there is no link.
    if (matches?.length !== 1) return part;
    return (
      <Link
        key={index}
        href={`/tasks?task=${matches[0].id}`}
        onClick={onOpenTask}
        className="rounded-sm font-semibold text-ring outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
      >
        {part}
      </Link>
    );
  });
}
