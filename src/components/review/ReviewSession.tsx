// src/components/review/ReviewSession.tsx
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  pickMode,
  type QueueCard,
  type ReviewGrade,
  type ReviewMode,
} from "@/lib/review";
import Flashcard from "./Flashcard";
import SpellingTest from "./SpellingTest";
import ClozeTest from "./ClozeTest";
import ReviewProgress from "./ReviewProgress";

type Phase = "loading" | "active" | "empty" | "done" | "error";

interface SessionItem {
  card: QueueCard;
  mode: ReviewMode;
}

export default function ReviewSession({ tag }: { tag: string | null }) {
  const [phase, setPhase] = useState<Phase>("loading");
  const [items, setItems] = useState<SessionItem[]>([]);
  const [index, setIndex] = useState(0);
  const [reviewed, setReviewed] = useState(0);
  const [streak, setStreak] = useState<number | null>(null);
  const [canUndo, setCanUndo] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const errorRef = useRef<string>("");

  // 拉队列
  const loadQueue = useCallback(async () => {
    setPhase("loading");
    try {
      const url = tag
        ? `/api/review/queue?tag=${encodeURIComponent(tag)}`
        : "/api/review/queue";
      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok) {
        errorRef.current = data.error ?? "加载失败";
        setPhase("error");
        return;
      }
      const cards: QueueCard[] = data.cards;
      if (cards.length === 0) {
        setPhase("empty");
        return;
      }
      setItems(cards.map((card) => ({ card, mode: pickMode(card.state) })));
      setIndex(0);
      setReviewed(0);
      setCanUndo(false);
      setPhase("active");
    } catch {
      errorRef.current = "网络异常";
      setPhase("error");
    }
  }, [tag]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const current = items[index];
  const total = items.length;

  // 提交评分
  const submitGrade = useCallback(
    async (grade: ReviewGrade) => {
      if (!current || submitting) return;
      setSubmitting(true);
      try {
        const res = await fetch("/api/review/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            cardId: current.card.cardId,
            grade,
            mode: current.mode,
          }),
        });
        const data = await res.json();
        if (res.ok && typeof data.streak === "number") setStreak(data.streak);
        setReviewed((n) => n + 1);
        setCanUndo(true);

        if (index + 1 >= total) {
          setPhase("done");
        } else {
          setIndex((i) => i + 1);
        }
      } catch {
        // 失败也前进,避免卡住;真实生产可加重试队列
        setIndex((i) => (i + 1 >= total ? i : i + 1));
        if (index + 1 >= total) setPhase("done");
      } finally {
        setSubmitting(false);
      }
    },
    [current, submitting, index, total],
  );

  // 撤销上一次
  const undo = useCallback(async () => {
    if (!canUndo || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/review/undo", { method: "POST" });
      if (res.ok) {
        setCanUndo(false);
        setReviewed((n) => Math.max(0, n - 1));
        // 回退到上一张(若已 done 则回到最后一张)
        setPhase("active");
        setIndex((i) => Math.max(0, i - 1));
      }
    } finally {
      setSubmitting(false);
    }
  }, [canUndo, submitting]);

  // 撤销快捷键 Z(全局,模式组件内另有评分快捷键)
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.key === "z" || e.key === "Z") && !e.metaKey && !e.ctrlKey) {
        const el = document.activeElement;
        const typing =
          el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement;
        if (!typing) {
          e.preventDefault();
          undo();
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo]);

  const header = useMemo(
    () => (
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">复习</h1>
          <p className="mt-1 text-[13px] text-ink-soft">
            {tag ? `词书:${tag}` : "全部到期单词"}
          </p>
        </div>
        {streak !== null && (
          <div className="text-right">
            <div className="font-display text-xl font-semibold text-clay">{streak}</div>
            <div className="text-[11px] text-ink-faint">连续打卡(天)</div>
          </div>
        )}
      </div>
    ),
    [tag, streak],
  );

  if (phase === "loading") {
    return (
      <div className="py-20 text-center text-ink-faint">正在准备今天的复习…</div>
    );
  }

  if (phase === "error") {
    return (
      <div className="space-y-4 py-16 text-center">
        <p className="text-clay">{errorRef.current}</p>
        <button className="btn-ghost" onClick={loadQueue}>
          重试
        </button>
      </div>
    );
  }

  if (phase === "empty") {
    return (
      <div className="space-y-6">
        {header}
        <div className="rounded-card border border-dashed border-line bg-white/60 px-6 py-16 text-center">
          <p className="font-display text-lg text-ink">今天没有要复习的词了 🎉</p>
          <p className="mx-auto mt-1.5 max-w-sm text-[14px] text-ink-soft">
            到期的卡片都清完了。可以去加几个新词,或者明天再来。
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link href="/words/new" className="btn-primary">
              加新词
            </Link>
            <Link href="/words" className="btn-ghost">
              看词库
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (phase === "done") {
    return (
      <div className="space-y-6">
        {header}
        <div className="rounded-card border border-line bg-white px-6 py-16 text-center shadow-card">
          <p className="font-display text-2xl font-semibold text-ink">复习完成</p>
          <p className="mt-2 text-[15px] text-ink-soft">
            这一轮过了 <strong className="text-ink">{reviewed}</strong> 张卡。
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button className="btn-primary" onClick={loadQueue}>
              再来一轮
            </button>
            {canUndo && (
              <button className="btn-ghost" onClick={undo} disabled={submitting}>
                撤销上一张 (Z)
              </button>
            )}
            <Link href="/dashboard" className="btn-ghost">
              看统计
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // active
  return (
    <div className="space-y-5">
      {header}
      <ReviewProgress current={reviewed} total={total} canUndo={canUndo} onUndo={undo} />

      {current && (
        <div key={current.card.cardId + index}>
          {current.mode === "FLASHCARD" && (
            <Flashcard card={current.card} onGrade={submitGrade} disabled={submitting} />
          )}
          {current.mode === "SPELLING" && (
            <SpellingTest card={current.card} onGrade={submitGrade} disabled={submitting} />
          )}
          {current.mode === "CLOZE" && (
            <ClozeTest card={current.card} onGrade={submitGrade} disabled={submitting} />
          )}
        </div>
      )}
    </div>
  );
}
