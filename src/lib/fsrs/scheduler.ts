// src/lib/fsrs/scheduler.ts
// 数据库层调度:取待复习队列、落地一次评分(更新卡 + 写日志 + 更新打卡)、撤销上次评分。
// 调度数学全部委托给 engine.ts,这里只管数据库与队列组装。

import { Prisma, CardState, ReviewMode } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  scheduleCard,
  INT_TO_GRADE,
  type ReviewGrade,
  type SchedulableCard,
} from "@/lib/fsrs/engine";

// 队列里返回给前端的一张卡(含其单词内容,三种模式都够用)
export interface ReviewCard {
  cardId: string;
  wordId: string;
  direction: "EN_TO_ZH" | "ZH_TO_EN";
  state: CardState;
  term: string;
  phonetic: string | null;
  audioUrl: string | null;
  definition: string;
  partOfSpeech: string | null;
  examples: { en: string; zh?: string }[];
  userContext: string | null;
}

interface GetDueOptions {
  userId: string;
  tag?: string | null;
  now?: Date;
  newLimit?: number;
  reviewLimit?: number;
}

// ── 取今日队列:到期复习卡(due<=now 且非 New)+ 限量新卡(state=New) ──
export async function getDueCards(opts: GetDueOptions): Promise<ReviewCard[]> {
  const now = opts.now ?? new Date();

  // 用户每日上限(传入优先,否则读用户配置)
  const user = await prisma.user.findUnique({
    where: { id: opts.userId },
    select: { dailyNewLimit: true, dailyReviewLimit: true },
  });
  const newLimit = opts.newLimit ?? user?.dailyNewLimit ?? 15;
  const reviewLimit = opts.reviewLimit ?? user?.dailyReviewLimit ?? 200;

  const tagFilter: Prisma.CardWhereInput = opts.tag
    ? { word: { tags: { some: { tag: { name: opts.tag } } }, isArchived: false } }
    : { word: { isArchived: false } };

  // 到期的"复习/学习中/重新学习"卡
  const dueReviews = await prisma.card.findMany({
    where: {
      userId: opts.userId,
      due: { lte: now },
      state: { not: CardState.New },
      ...tagFilter,
    },
    orderBy: { due: "asc" }, // 越早到期越靠前
    take: reviewLimit,
    include: { word: true },
  });

  // 受限的新卡
  const newCards = await prisma.card.findMany({
    where: {
      userId: opts.userId,
      state: CardState.New,
      ...tagFilter,
    },
    orderBy: { word: { createdAt: "asc" } }, // 先录入的先学
    take: newLimit,
    include: { word: true },
  });

  const mapped = [...dueReviews, ...newCards].map((c): ReviewCard => ({
    cardId: c.id,
    wordId: c.wordId,
    direction: c.direction,
    state: c.state,
    term: c.word.term,
    phonetic: c.word.phonetic,
    audioUrl: c.word.audioUrl,
    definition: c.word.definition,
    partOfSpeech: c.word.partOfSpeech,
    examples: (c.word.examples as unknown as { en: string; zh?: string }[]) ?? [],
    userContext: c.word.userContext,
  }));

  return mapped;
}

// 队列计数(仪表盘用):今日待复习 / 可学新词
export async function getDueCounts(userId: string, now = new Date()) {
  const [reviewDue, newAvail] = await Promise.all([
    prisma.card.count({
      where: {
        userId,
        due: { lte: now },
        state: { not: CardState.New },
        word: { isArchived: false },
      },
    }),
    prisma.card.count({
      where: { userId, state: CardState.New, word: { isArchived: false } },
    }),
  ]);
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { dailyNewLimit: true },
  });
  const newLimit = user?.dailyNewLimit ?? 15;
  return { reviewDue, newAvailable: Math.min(newAvail, newLimit), newTotal: newAvail };
}

// ── 落地一次评分 ──
export async function applyReview(params: {
  userId: string;
  cardId: string;
  grade: ReviewGrade;
  mode: ReviewMode;
  now?: Date;
}) {
  const now = params.now ?? new Date();

  const card = await prisma.card.findFirst({
    where: { id: params.cardId, userId: params.userId },
  });
  if (!card) throw new Error("卡片不存在");

  const user = await prisma.user.findUnique({
    where: { id: params.userId },
    select: { retention: true, fsrsParams: true, lastStudiedAt: true, streak: true },
  });

  const schedulable: SchedulableCard = {
    due: card.due,
    stability: card.stability,
    difficulty: card.difficulty,
    reps: card.reps,
    lapses: card.lapses,
    scheduledDays: card.scheduledDays,
    lastReview: card.lastReview,
    state: card.state,
  };

  const out = scheduleCard(schedulable, params.grade, now, {
    retention: user?.retention ?? 0.9,
    weights: (user?.fsrsParams as number[] | null) ?? null,
  });

  // 事务:更新卡 + 写日志 + 更新打卡
  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.card.update({
      where: { id: card.id },
      data: {
        due: out.card.due,
        stability: out.card.stability,
        difficulty: out.card.difficulty,
        reps: out.card.reps,
        lapses: out.card.lapses,
        scheduledDays: out.card.scheduledDays,
        lastReview: out.card.lastReview,
        state: out.card.state,
      },
    });

    await tx.reviewLog.create({
      data: {
        userId: params.userId,
        cardId: card.id,
        rating: out.log.rating,
        reviewMode: params.mode,
        stateBefore: out.log.stateBefore,
        difficultyBefore: out.log.difficultyBefore,
        stabilityBefore: out.log.stabilityBefore,
        dueBefore: out.log.dueBefore,
        scheduledDays: out.log.scheduledDays,
        elapsedDays: out.log.elapsedDays,
        reviewedAt: now,
      },
    });

    // 打卡:跨自然日则 streak+1(或断签重置为1)
    const streakInfo = computeStreak(user?.lastStudiedAt ?? null, user?.streak ?? 0, now);
    await tx.user.update({
      where: { id: params.userId },
      data: { lastStudiedAt: now, streak: streakInfo.streak },
    });

    return { updated, streak: streakInfo.streak };
  });

  return {
    cardId: card.id,
    nextDue: result.updated.due,
    newState: result.updated.state,
    streak: result.streak,
  };
}

// ── 撤销上一次评分:读最近一条日志的快照,写回卡片,删日志 ──
export async function undoLastReview(userId: string) {
  const lastLog = await prisma.reviewLog.findFirst({
    where: { userId },
    orderBy: { reviewedAt: "desc" },
  });
  if (!lastLog) return { undone: false as const };

  await prisma.$transaction(async (tx) => {
    // 从快照恢复卡片到评分前;reps/lapses 回退在快照里没有直接存,
    // 但 ReviewLog 是评分前状态:reps 减 1,若该次曾增加 lapses 也回退。
    const card = await tx.card.findUnique({ where: { id: lastLog.cardId } });
    if (card) {
      const wasAgain = lastLog.rating === 1; // Again 会 +1 lapse
      await tx.card.update({
        where: { id: lastLog.cardId },
        data: {
          state: lastLog.stateBefore,
          difficulty: lastLog.difficultyBefore,
          stability: lastLog.stabilityBefore,
          due: lastLog.dueBefore,
          scheduledDays: lastLog.scheduledDays,
          reps: Math.max(0, card.reps - 1),
          lapses: wasAgain ? Math.max(0, card.lapses - 1) : card.lapses,
          // lastReview 无法精确还原到上上次,置 null 不影响下次调度正确性
          lastReview: null,
        },
      });
    }
    await tx.reviewLog.delete({ where: { id: lastLog.id } });
  });

  return { undone: true as const, cardId: lastLog.cardId };
}

// 连续打卡天数计算(纯函数,导出供测试)。按本地自然日比较。
export function computeStreak(
  lastStudiedAt: Date | null,
  currentStreak: number,
  now: Date,
): { streak: number; isNewDay: boolean } {
  if (!lastStudiedAt) return { streak: 1, isNewDay: true };

  const dayMs = 24 * 60 * 60 * 1000;
  const startOfDay = (d: Date) =>
    Math.floor(new Date(d).setHours(0, 0, 0, 0) / dayMs);
  const lastDay = startOfDay(lastStudiedAt);
  const nowDay = startOfDay(now);
  const diff = nowDay - lastDay;

  if (diff === 0) return { streak: currentStreak, isNewDay: false }; // 同一天,不变
  if (diff === 1) return { streak: currentStreak + 1, isNewDay: true }; // 连续
  return { streak: 1, isNewDay: true }; // 断签,重置
}

export { INT_TO_GRADE };
