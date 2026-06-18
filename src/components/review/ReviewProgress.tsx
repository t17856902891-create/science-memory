// src/components/review/ReviewProgress.tsx
"use client";

export default function ReviewProgress({
  current,
  total,
  canUndo,
  onUndo,
}: {
  current: number;
  total: number;
  canUndo: boolean;
  onUndo: () => void;
}) {
  const pct = total > 0 ? Math.min(100, (current / total) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-sage-100">
        <div
          className="h-full rounded-full bg-ink transition-[width] duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="shrink-0 font-mono text-[12px] text-ink-faint">
        {current}/{total}
      </span>
      <button
        onClick={onUndo}
        disabled={!canUndo}
        className="shrink-0 rounded-md px-2 py-1 text-[12px] text-ink-faint transition hover:text-ink disabled:opacity-30"
        title="撤销上一张 (Z)"
      >
        ↩ 撤销
      </button>
    </div>
  );
}
