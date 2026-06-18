// src/lib/fsrs/engine.ts
// FSRS 调度引擎核心。封装 ts-fsrs,并负责在 ts-fsrs 的数值枚举与 Prisma 字符串枚举之间转换。
// 设计:纯函数 + 显式输入输出,便于单元测试,不直接碰数据库(DB 操作在 scheduler.ts)。

import {
  fsrs,
  generatorParameters,
  Rating,
  State,
  type Grade,
  type Card as FsrsCard,
  type FSRS,
} from "ts-fsrs";
import { CardState } from "@prisma/client";

// 我们 UI 的四个评分按钮 → ts-fsrs Rating
export type ReviewGrade = "again" | "hard" | "good" | "easy";

// 用 Grade(不含 Manual)而非 Rating,以匹配 next()/repeat() 的入参类型
export const GRADE_TO_RATING: Record<ReviewGrade, Grade> = {
  again: Rating.Again, // 1
  hard: Rating.Hard, // 2
  good: Rating.Good, // 3
  easy: Rating.Easy, // 4
};

// 数据库存的是 1/2/3/4(见 ReviewLog.rating),这里给出整数映射
export const GRADE_TO_INT: Record<ReviewGrade, number> = {
  again: 1,
  hard: 2,
  good: 3,
  easy: 4,
};

export const INT_TO_GRADE: Record<number, ReviewGrade> = {
  1: "again",
  2: "hard",
  3: "good",
  4: "easy",
};

// ── Prisma CardState ↔ ts-fsrs State ──
const PRISMA_TO_FSRS_STATE: Record<CardState, State> = {
  [CardState.New]: State.New,
  [CardState.Learning]: State.Learning,
  [CardState.Review]: State.Review,
  [CardState.Relearning]: State.Relearning,
};

const FSRS_TO_PRISMA_STATE: Record<number, CardState> = {
  [State.New]: CardState.New,
  [State.Learning]: CardState.Learning,
  [State.Review]: CardState.Review,
  [State.Relearning]: CardState.Relearning,
};

export function toPrismaState(s: State | number): CardState {
  return FSRS_TO_PRISMA_STATE[s as number] ?? CardState.New;
}
export function toFsrsState(s: CardState): State {
  return PRISMA_TO_FSRS_STATE[s];
}

// 我们 Card 表里与调度相关的字段子集(scheduler.ts 从 Prisma 行里挑这些传进来)
export interface SchedulableCard {
  due: Date;
  stability: number;
  difficulty: number;
  reps: number;
  lapses: number;
  scheduledDays: number;
  lastReview: Date | null;
  state: CardState;
}

// 把我们的卡片字段还原成 ts-fsrs 需要的 Card 形状
export function toFsrsCard(c: SchedulableCard): FsrsCard {
  return {
    due: c.due,
    stability: c.stability,
    difficulty: c.difficulty,
    elapsed_days: 0, // ts-fsrs 内部会按 now 与 last_review 重新计算
    scheduled_days: c.scheduledDays,
    reps: c.reps,
    lapses: c.lapses,
    state: toFsrsState(c.state),
    last_review: c.lastReview ?? undefined,
  };
}

// 调度结果:更新后的卡片字段 + 用于 ReviewLog 的"评分前快照"
export interface ScheduleOutput {
  card: {
    due: Date;
    stability: number;
    difficulty: number;
    reps: number;
    lapses: number;
    scheduledDays: number;
    lastReview: Date;
    state: CardState;
  };
  log: {
    // 评分前快照(来自 ts-fsrs RecordLog.log)
    stateBefore: CardState;
    difficultyBefore: number;
    stabilityBefore: number;
    dueBefore: Date;
    scheduledDays: number;
    elapsedDays: number;
    rating: number;
  };
}

let cachedScheduler: { key: string; instance: FSRS } | null = null;

// 构建调度器。retention 与可选的 weights(用户优化后参数)决定行为。
// 关闭 fuzz 以保证测试可复现;生产可按需开启(下方注释)。
export function buildScheduler(opts?: {
  retention?: number;
  weights?: number[] | null;
  enableFuzz?: boolean;
}): FSRS {
  const retention = opts?.retention ?? 0.9;
  const weights = opts?.weights ?? undefined;
  const enableFuzz = opts?.enableFuzz ?? false;

  const key = JSON.stringify({ retention, weights, enableFuzz });
  if (cachedScheduler && cachedScheduler.key === key) return cachedScheduler.instance;

  const params = generatorParameters({
    request_retention: retention,
    enable_fuzz: enableFuzz,
    ...(weights ? { w: weights } : {}),
  });
  const instance = fsrs(params);
  cachedScheduler = { key, instance };
  return instance;
}

// ⭐ 核心:给定一张卡 + 评分 + 当前时间,算出新状态与日志快照。纯函数。
export function scheduleCard(
  card: SchedulableCard,
  grade: ReviewGrade,
  now: Date,
  opts?: { retention?: number; weights?: number[] | null; enableFuzz?: boolean },
): ScheduleOutput {
  const scheduler = buildScheduler(opts);
  const rating = GRADE_TO_RATING[grade];
  const result = scheduler.next(toFsrsCard(card), now, rating);
  const nc = result.card;
  const log = result.log;

  return {
    card: {
      due: nc.due,
      stability: nc.stability,
      difficulty: nc.difficulty,
      reps: nc.reps,
      lapses: nc.lapses,
      scheduledDays: nc.scheduled_days,
      lastReview: now,
      state: toPrismaState(nc.state),
    },
    log: {
      stateBefore: toPrismaState(log.state),
      difficultyBefore: log.difficulty,
      stabilityBefore: log.stability,
      dueBefore: log.due,
      scheduledDays: log.scheduled_days,
      elapsedDays: log.elapsed_days,
      rating: GRADE_TO_INT[grade],
    },
  };
}

// 预览四个评分各自的下次间隔(复习界面在按钮上显示"还要 3 天/15 天"用)。
export function previewIntervals(
  card: SchedulableCard,
  now: Date,
  opts?: { retention?: number; weights?: number[] | null },
): Record<ReviewGrade, { due: Date; scheduledDays: number; state: CardState }> {
  const scheduler = buildScheduler({ ...opts, enableFuzz: false });
  const record = scheduler.repeat(toFsrsCard(card), now); // 返回四个评分的结果
  const grades: ReviewGrade[] = ["again", "hard", "good", "easy"];
  const out = {} as Record<ReviewGrade, { due: Date; scheduledDays: number; state: CardState }>;
  for (const g of grades) {
    const r = record[GRADE_TO_RATING[g]];
    out[g] = {
      due: r.card.due,
      scheduledDays: r.card.scheduled_days,
      state: toPrismaState(r.card.state),
    };
  }
  return out;
}

// stability 超过阈值视为"已掌握"(派生展示状态,不入库)
export const MASTERED_THRESHOLD_DAYS = 21;
export function isMastered(stability: number): boolean {
  return stability >= MASTERED_THRESHOLD_DAYS;
}
