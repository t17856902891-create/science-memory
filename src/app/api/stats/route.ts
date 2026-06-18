// src/app/api/stats/route.ts
import { NextResponse } from "next/server";
import { CardState } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/session";
import { getDueCounts } from "@/lib/fsrs/scheduler";
import { MASTERED_THRESHOLD_DAYS } from "@/lib/fsrs/engine";

export const dynamic = "force-dynamic";

export async function GET() {
  const userId = await getCurrentUserId();
  if (!userId) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const now = new Date();

  const [counts, user, totalWords, stateGroups, masteredCards, last30Logs] =
    await Promise.all([
      getDueCounts(userId, now),
      prisma.user.findUnique({
        where: { id: userId },
        select: { streak: true, lastStudiedAt: true, retention: true },
      }),
      prisma.word.count({ where: { userId, isArchived: false } }),
      prisma.card.groupBy({
        by: ["state"],
        where: { userId, word: { isArchived: false } },
        _count: true,
      }),
      prisma.card.count({
        where: {
          userId,
          stability: { gte: MASTERED_THRESHOLD_DAYS },
          word: { isArchived: false },
        },
      }),
      prisma.reviewLog.findMany({
        where: {
          userId,
          reviewedAt: { gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) },
        },
        select: { reviewedAt: true, rating: true },
        orderBy: { reviewedAt: "asc" },
      }),
    ]);

  // 状态分布
  const stateMap: Record<string, number> = {
    New: 0,
    Learning: 0,
    Review: 0,
    Relearning: 0,
  };
  for (const g of stateGroups) stateMap[g.state] = g._count;

  // 今日是否已打卡
  const studiedToday =
    user?.lastStudiedAt != null &&
    new Date(user.lastStudiedAt).toDateString() === now.toDateString();

  // 近 30 天每日:复习总次数 + 当日正确率(rating>=3 视为记得)
  const byDay = new Map<string, { total: number; correct: number }>();
  for (const log of last30Logs) {
    const key = new Date(log.reviewedAt).toISOString().slice(0, 10);
    const d = byDay.get(key) ?? { total: 0, correct: 0 };
    d.total += 1;
    if (log.rating >= 3) d.correct += 1;
    byDay.set(key, d);
  }
  const history = Array.from(byDay.entries()).map(([date, d]) => ({
    date,
    reviews: d.total,
    retention: d.total > 0 ? Math.round((d.correct / d.total) * 100) : 0,
  }));

  return NextResponse.json({
    todayReviewDue: counts.reviewDue,
    todayNewAvailable: counts.newAvailable,
    streak: user?.streak ?? 0,
    studiedToday,
    totalWords,
    totalCards:
      stateMap.New + stateMap.Learning + stateMap.Review + stateMap.Relearning,
    masteredCards,
    stateDistribution: stateMap,
    targetRetention: Math.round((user?.retention ?? 0.9) * 100),
    history,
  });
}
