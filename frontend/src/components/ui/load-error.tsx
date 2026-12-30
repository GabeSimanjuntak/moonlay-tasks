import { Button } from "@/components/ui/button";

type LoadErrorProps = { error: Error; onRetry: () => void };

/** Shown in place of content that could not be loaded. */
export function LoadError({ error, onRetry }: LoadErrorProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-4 rounded-lg border bg-card px-6 py-12 text-center"
    >
      <p className="font-medium">{error.message}</p>
      <Button variant="outline" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
