// src/app/(app)/words/page.tsx
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/session";
import WordList from "@/components/WordList";
import type { Example } from "@/types/word";

export const dynamic = "force-dynamic";

// stability 超过该天数即视为"已掌握"(派生状态,不入库)
const MASTERED_THRESHOLD_DAYS = 21;

export default async function WordsPage() {
  const userId = await getCurrentUserId();
  if (!userId) return null;

  const [words, tags] = await Promise.all([
    prisma.word.findMany({
      where: { userId, isArchived: false },
      orderBy: { createdAt: "desc" },
      include: {
        tags: { include: { tag: true } },
        cards: { select: { direction: true, state: true, stability: true, due: true } },
      },
      take: 300,
    }),
    prisma.tag.findMany({
      where: { userId },
      orderBy: { name: "asc" },
      include: { _count: { select: { words: true } } },
    }),
  ]);

  const items = words.map((w) => {
    const mastered =
      w.cards.length > 0 &&
      w.cards.every((c) => c.stability >= MASTERED_THRESHOLD_DAYS);
    return {
      id: w.id,
      term: w.term,
      phonetic: w.phonetic,
      definition: w.definition,
      partOfSpeech: w.partOfSpeech,
      userContext: w.userContext,
      examples: (w.examples as unknown as Example[]) ?? [],
      tags: w.tags.map((t) => t.tag.name),
      createdAt: w.createdAt.toISOString(),
      mastered,
      cardStates: w.cards.map((c) => c.state),
    };
  });

  const tagList = tags.map((t) => ({ name: t.name, count: t._count.words }));

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">词库</h1>
          <p className="mt-1 text-[14px] text-ink-soft">
            共 {items.length} 个词 · 每个词含 2 张复习卡
          </p>
        </div>
        <Link href="/words/new" className="btn-primary">
          + 加词
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="rounded-card border border-dashed border-line bg-white/60 px-6 py-14 text-center">
          <p className="font-display text-lg text-ink">词库还是空的</p>
          <p className="mx-auto mt-1.5 max-w-sm text-[14px] text-ink-soft">
            下次读邮件或文档遇到不认识的词,直接加进来。系统会替你安排好每一次复习。
          </p>
          <Link href="/words/new" className="btn-primary mt-5">
            加第一个词
          </Link>
        </div>
      ) : (
        <WordList items={items} tags={tagList} />
      )}
    </div>
  );
}
