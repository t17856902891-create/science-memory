// src/components/dashboard/TagDecks.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface TagInfo {
  id: string;
  name: string;
  color: string;
  count: number;
}

// 每个标签是一个"词书",点进去就是按该标签过滤的复习会话。
export default function TagDecks() {
  const [tags, setTags] = useState<TagInfo[] | null>(null);

  useEffect(() => {
    fetch("/api/tags")
      .then((r) => r.json())
      .then((d) => setTags(d.tags ?? []))
      .catch(() => setTags([]));
  }, []);

  if (!tags) return <p className="text-[13px] text-ink-faint">加载标签中…</p>;

  if (tags.length === 0) {
    return (
      <p className="rounded-card border border-dashed border-line bg-white/60 px-4 py-6 text-center text-[13px] text-ink-faint">
        还没有标签。录入单词时打上「工作邮件」「雅思阅读」这类标签,就能在这里按词书复习。
      </p>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {tags.map((t) => (
        <Link
          key={t.id}
          href={`/review?tag=${encodeURIComponent(t.name)}`}
          className="group rounded-card border border-line bg-white p-4 shadow-card transition hover:shadow-lift"
        >
          <div className="flex items-center justify-between">
            <span className="font-medium text-ink">{t.name}</span>
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: t.color }}
            />
          </div>
          <div className="mt-2 text-[12px] text-ink-faint">
            {t.count} 个词 · 点击复习
          </div>
        </Link>
      ))}
    </div>
  );
}
