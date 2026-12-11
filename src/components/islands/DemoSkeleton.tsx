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
      className="flex min-h-[440px] w-full flex-col gap-3 rounded-[var(--radius,1rem)] border border-[var(--border,#26263a)] bg-[var(--card,#0f0f18)] p-4"
      role="status"
      aria-busy="true"
      aria-live="polite"
    >
      <span className="text-xs uppercase tracking-wide opacity-50">{label}</span>
      <div className="grid flex-1 content-center gap-3 sm:grid-cols-2">
        {[0, 1, 2, 3].map((index) => (
          <div
            key={index}
            className="h-16 animate-pulse rounded-[calc(var(--radius,1rem)-0.5rem)] border border-[var(--border,#26263a)] bg-[var(--background,#07070b)] opacity-60"
          />
        ))}
      </div>
    </div>
  );
}
