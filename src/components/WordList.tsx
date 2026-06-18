// src/components/WordList.tsx
"use client";

import { useMemo, useState } from "react";
import type { Example } from "@/types/word";

interface WordItem {
  id: string;
  term: string;
  phonetic: string | null;
  definition: string;
  partOfSpeech: string | null;
  userContext: string | null;
  examples: Example[];
  tags: string[];
  createdAt: string;
  mastered: boolean;
  cardStates: string[];
}

export default function WordList({
  items,
  tags,
}: {
  items: WordItem[];
  tags: { name: string; count: number }[];
}) {
  const [q, setQ] = useState("");
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return items.filter((w) => {
      if (activeTag && !w.tags.includes(activeTag)) return false;
      if (!query) return true;
      return (
        w.term.toLowerCase().includes(query) ||
        w.definition.toLowerCase().includes(query)
      );
    });
  }, [items, q, activeTag]);

  return (
    <div className="space-y-4">
      {/* 搜索 + 标签筛选 */}
      <div className="space-y-3">
        <input
          className="field"
          placeholder="搜索单词或释义"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setActiveTag(null)}
              className={`chip ${activeTag === null ? "border-ink bg-ink text-paper" : ""}`}
            >
              全部 {items.length}
            </button>
            {tags.map((t) => (
              <button
                key={t.name}
                onClick={() => setActiveTag(activeTag === t.name ? null : t.name)}
                className={`chip ${
                  activeTag === t.name ? "border-ink bg-ink text-paper" : ""
                }`}
              >
                {t.name} {t.count}
              </button>
            ))}
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <p className="py-8 text-center text-[14px] text-ink-faint">没有匹配的词。</p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-white">
          {filtered.map((w) => {
            const open = expanded === w.id;
            return (
              <li key={w.id}>
                <button
                  onClick={() => setExpanded(open ? null : w.id)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-sage-50/60"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-[17px] font-semibold text-ink">
                        {w.term}
                      </span>
                      {w.phonetic && (
                        <span className="font-mono text-[12px] text-ink-faint">
                          {w.phonetic}
                        </span>
                      )}
                      {w.mastered && (
                        <span className="rounded-full bg-ok/10 px-1.5 py-0.5 text-[10px] text-ok">
                          已掌握
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-[13px] text-ink-soft">
                      {w.partOfSpeech && (
                        <span className="text-ink-faint">{w.partOfSpeech} </span>
                      )}
                      {w.definition}
                    </p>
                  </div>
                  {w.tags.length > 0 && (
                    <div className="hidden shrink-0 gap-1 sm:flex">
                      {w.tags.slice(0, 2).map((t) => (
                        <span key={t} className="chip text-[11px]">
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </button>

                {open && (
                  <div className="space-y-3 border-t border-line bg-sage-50/30 px-4 py-3 text-[13px]">
                    {w.userContext && (
                      <div>
                        <span className="text-ink-faint">你的语境:</span>
                        <p className="mt-0.5 text-ink-soft">{w.userContext}</p>
                      </div>
                    )}
                    {w.examples.length > 0 && (
                      <div>
                        <span className="text-ink-faint">例句:</span>
                        <ul className="mt-0.5 space-y-0.5 text-ink-soft">
                          {w.examples.map((e, i) => (
                            <li key={i}>· {e.en}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {w.tags.map((t) => (
                        <span key={t} className="chip text-[11px]">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
