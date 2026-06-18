// src/components/review/GradeButtons.tsx
"use client";

import { GRADE_LABELS, type ReviewGrade } from "@/lib/review";

const ORDER: ReviewGrade[] = ["again", "hard", "good", "easy"];
const STYLES: Record<ReviewGrade, string> = {
  again: "border-clay/30 bg-clay/5 text-clay hover:bg-clay/10",
  hard: "border-amber/30 bg-amber/5 text-amber hover:bg-amber/10",
  good: "border-ok/30 bg-ok/5 text-ok hover:bg-ok/10",
  easy: "border-sky/30 bg-sky/5 text-sky hover:bg-sky/10",
};
const KEY: Record<ReviewGrade, string> = {
  again: "1",
  hard: "2",
  good: "3",
  easy: "4",
};

export default function GradeButtons({
  onGrade,
  disabled,
}: {
  onGrade: (g: ReviewGrade) => void;
  disabled?: boolean;
}) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {ORDER.map((g) => (
        <button
          key={g}
          onClick={() => onGrade(g)}
          disabled={disabled}
          className={`flex flex-col items-center gap-1 rounded-card border py-3 text-sm font-medium transition active:scale-[0.98] disabled:opacity-50 ${STYLES[g]}`}
        >
          <span>{GRADE_LABELS[g]}</span>
          <kbd className="rounded bg-white/70 px-1.5 text-[11px] font-normal text-ink-faint">
            {KEY[g]}
          </kbd>
        </button>
      ))}
    </div>
  );
}
