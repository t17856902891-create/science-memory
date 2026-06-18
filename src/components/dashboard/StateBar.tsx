// src/components/dashboard/StateBar.tsx
"use client";

// 卡片状态分布的水平堆叠条。Mastered 从 Review 里单独切出来展示。
export default function StateBar({
  dist,
  mastered,
}: {
  dist: { New: number; Learning: number; Review: number; Relearning: number };
  mastered: number;
}) {
  // Review 态里已掌握的部分单独显示;其余 Review 仍算"复习中"
  const reviewActive = Math.max(0, dist.Review - mastered);
  const segments = [
    { label: "新词", value: dist.New, color: "bg-sage-300" },
    { label: "学习中", value: dist.Learning, color: "bg-amber" },
    { label: "重新学习", value: dist.Relearning, color: "bg-clay" },
    { label: "复习中", value: reviewActive, color: "bg-sky" },
    { label: "已掌握", value: mastered, color: "bg-ok" },
  ].filter((s) => s.value > 0);

  const total = segments.reduce((a, s) => a + s.value, 0);

  if (total === 0) {
    return <p className="py-4 text-[13px] text-ink-faint">还没有卡片。</p>;
  }

  return (
    <div className="space-y-3">
      <div className="flex h-3 overflow-hidden rounded-full">
        {segments.map((s) => (
          <div
            key={s.label}
            className={s.color}
            style={{ width: `${(s.value / total) * 100}%` }}
            title={`${s.label}: ${s.value}`}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1.5">
        {segments.map((s) => (
          <span key={s.label} className="inline-flex items-center gap-1.5 text-[12px]">
            <span className={`h-2.5 w-2.5 rounded-sm ${s.color}`} />
            <span className="text-ink-soft">{s.label}</span>
            <span className="font-mono text-ink-faint">{s.value}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
