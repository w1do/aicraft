/**
 * Заглушка холста с той же высотой, что и сам холст: место под остров
 * зарезервировано, поэтому подгрузка не двигает контент (CLS).
 */
export interface DemoSkeletonProps {
  label: string;
}

export function DemoSkeleton({ label }: DemoSkeletonProps) {
  return (
    <div
      className="flex h-[440px] w-full flex-col gap-3 rounded-md border border-line bg-paper p-4"
      role="status"
      aria-busy="true"
      aria-live="polite"
    >
      <span className="text-sm uppercase tracking-wide text-ink-muted">{label}</span>
      <div className="grid flex-1 content-center gap-3 sm:grid-cols-2">
        {[0, 1, 2, 3].map((index) => (
          <div
            key={index}
            className="h-16 animate-pulse rounded-sm border border-line bg-paper-warm"
          />
        ))}
      </div>
    </div>
  );
}
