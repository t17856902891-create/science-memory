// src/components/dashboard/DashboardView.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import StateBar from "./StateBar";
import RetentionChart from "./RetentionChart";
import TagDecks from "./TagDecks";

interface Stats {
  todayReviewDue: number;
  todayNewAvailable: number;
  streak: number;
  studiedToday: boolean;
  totalWords: number;
  totalCards: number;
  masteredCards: number;
  stateDistribution: {
    New: number;
    Learning: number;
    Review: number;
    Relearning: number;
  };
  targetRetention: number;
  history: { date: string; reviews: number; retention: number }[];
}

export default function DashboardView() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/stats")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setStats(d);
      })
      .catch(() => setError("加载失败"));
  }, []);

  if (error) {
    return <p className="py-16 text-center text-clay">{error}</p>;
  }
  if (!stats) {
    return <p className="py-16 text-center text-ink-faint">加载统计中…</p>;
  }

  const masteredPct =
    stats.totalCards > 0
      ? Math.round((stats.masteredCards / stats.totalCards) * 100)
      : 0;

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">仪表盘</h1>
          <p className="mt-1 text-[14px] text-ink-soft">
            {stats.studiedToday ? "今天已经复习过了 👍" : "今天还没开始复习"}
          </p>
        </div>
        <Link href="/review" className="btn-primary">
          开始复习
        </Link>
      </div>

      {/* 关键指标 */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Metric
          value={stats.todayReviewDue}
          label="今日待复习"
          accent="text-clay"
          href="/review"
        />
        <Metric
          value={stats.todayNewAvailable}
          label="可学新词"
          accent="text-sky"
          href="/review"
        />
        <Metric value={stats.streak} label="连续打卡(天)" accent="text-amber" />
        <Metric value={stats.totalWords} label="单词总数" accent="text-ink" href="/words" />
      </div>

      {/* 掌握进度 */}
      <section className="rounded-card border border-line bg-white p-5 shadow-card">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-display text-lg font-semibold">掌握进度</h2>
          <span className="text-[13px] text-ink-soft">
            {stats.masteredCards}/{stats.totalCards} 张卡已掌握 ({masteredPct}%)
          </span>
        </div>
        <StateBar dist={stats.stateDistribution} mastered={stats.masteredCards} />
      </section>

      {/* 记忆持久度曲线 */}
      <section className="rounded-card border border-line bg-white p-5 shadow-card">
        <div className="mb-1 flex items-baseline justify-between">
          <h2 className="font-display text-lg font-semibold">近 30 天复习</h2>
          <span className="text-[13px] text-ink-faint">
            目标记忆保持率 {stats.targetRetention}%
          </span>
        </div>
        <p className="mb-4 text-[12px] text-ink-faint">
          柱:每日复习张数 · 线:当日答对率
        </p>
        {stats.history.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-ink-faint">
            还没有复习记录,复习几轮后这里会出现曲线。
          </p>
        ) : (
          <RetentionChart data={stats.history} target={stats.targetRetention} />
        )}
      </section>

      {/* 标签词书 */}
      <section>
        <h2 className="mb-3 font-display text-lg font-semibold">按标签复习</h2>
        <TagDecks />
      </section>
    </div>
  );
}

function Metric({
  value,
  label,
  accent,
  href,
}: {
  value: number;
  label: string;
  accent: string;
  href?: string;
}) {
  const inner = (
    <div className="rounded-card border border-line bg-white p-4 shadow-card transition hover:shadow-lift">
      <div className={`font-display text-3xl font-semibold ${accent}`}>{value}</div>
      <div className="mt-1 text-[12px] text-ink-faint">{label}</div>
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}
