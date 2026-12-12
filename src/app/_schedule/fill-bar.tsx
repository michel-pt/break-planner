/**
 * Booked seconds against capacity: a bar for the eye, the value as text, so the
 * fill level never depends on colour alone. `compact` shows a percentage, for
 * the narrow columns of the week view.
 */
export function FillBar({
  booked,
  capacity,
  compact = false,
}: {
  booked: number;
  capacity: number;
  compact?: boolean;
}) {
  const ratio = Math.min(1, booked / capacity);
  const full = booked >= capacity;
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2">
      <div
        aria-hidden
        className={`h-2 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800 ${compact ? "min-w-4 flex-1" : "hidden w-16 shrink-0 sm:block"}`}
      >
        <div
          className={full ? "h-full bg-amber-600" : "h-full bg-sky-600"}
          style={{ width: `${ratio * 100}%` }}
        />
      </div>
      <span
        className={`font-mono text-xs whitespace-nowrap tabular-nums ${compact ? "w-8 text-right" : ""} ${full ? "font-sans font-medium text-amber-700 dark:text-amber-500" : ""}`}
      >
        {compact
          ? full
            ? "full"
            : `${Math.round(ratio * 100)}%`
          : `${booked}/${capacity} s${full ? " full" : ""}`}
      </span>
    </div>
  );
}
