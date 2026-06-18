// src/lib/cards.ts
import { CardDirection } from "@prisma/client";
import { createEmptyCard } from "ts-fsrs";

// 录入一个 Word 时,自动生成两张方向相反的卡片(双向独立调度)。
// 用 ts-fsrs 的 createEmptyCard 初始化 FSRS 字段,确保与算法引擎(Phase 2)对齐。
export function buildInitialCards(wordId: string, userId: string) {
  const now = new Date();
  const directions: CardDirection[] = [CardDirection.EN_TO_ZH, CardDirection.ZH_TO_EN];

  return directions.map((direction) => {
    const c = createEmptyCard(now); // { due, stability, difficulty, reps, lapses, state, ... }
    return {
      userId,
      wordId,
      direction,
      due: c.due,
      stability: c.stability,
      difficulty: c.difficulty,
      reps: c.reps,
      lapses: c.lapses,
      scheduledDays: c.scheduled_days,
      // ts-fsrs State 枚举(0=New)与我们的 Prisma CardState 默认 New 对齐
      // state 字段用 Prisma 默认值 New,无需显式设置
    };
  });
}
