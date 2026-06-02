import { cn } from "@/lib/utils";

type EmptyStateProps = {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
};

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 px-6 py-16 text-center",
        className,
      )}
    >
      {icon && (
        <div className="flex size-12 items-center justify-center rounded-xl bg-accent-subtle text-accent">
          {icon}
        </div>
      )}
      <div className="max-w-sm space-y-1">
        <h2 className="font-display text-h2 text-ink">{title}</h2>
        {description && (
          <p className="text-small text-ink-muted">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}
