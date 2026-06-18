// src/lib/fsrs/engine.test.ts
// 运行: npm run test
// 这些测试验证调度引擎的核心不变量,不触碰数据库。

import { test } from "node:test";
import assert from "node:assert/strict";
import { createEmptyCard } from "ts-fsrs";
import {
  scheduleCard,
  previewIntervals,
  toPrismaState,
  toFsrsState,
  isMastered,
  GRADE_TO_INT,
  type SchedulableCard,
} from "./engine";
import { computeStreak } from "../fsrs/scheduler";
import { CardState } from "@prisma/client";

const NOW = new Date("2026-06-18T00:00:00Z");

// 用 ts-fsrs 的空卡构造我们的 SchedulableCard
function freshCard(): SchedulableCard {
  const c = createEmptyCard(NOW);
  return {
    due: c.due,
    stability: c.stability,
    difficulty: c.difficulty,
    reps: c.reps,
    lapses: c.lapses,
    scheduledDays: c.scheduled_days,
    lastReview: null,
    state: CardState.New,
  };
}

test("新卡评分后 reps 增加且记录 lastReview", () => {
  const card = freshCard();
  const out = scheduleCard(card, "good", NOW);
  assert.equal(out.card.reps, 1);
  assert.equal(out.card.lastReview.getTime(), NOW.getTime());
});

test("Again 应让下次到期最早,Easy 应让下次到期最晚", () => {
  const card = freshCard();
  const again = scheduleCard(card, "again", NOW).card.due.getTime();
  const hard = scheduleCard(card, "hard", NOW).card.due.getTime();
  const good = scheduleCard(card, "good", NOW).card.due.getTime();
  const easy = scheduleCard(card, "easy", NOW).card.due.getTime();
  assert.ok(again <= hard, "again 不应晚于 hard");
  assert.ok(hard <= good, "hard 不应晚于 good");
  assert.ok(good <= easy, "good 不应晚于 easy");
  assert.ok(again < easy, "again 必须早于 easy");
});

test("评分前快照:新卡的 stateBefore 应为 New", () => {
  const card = freshCard();
  const out = scheduleCard(card, "good", NOW);
  assert.equal(out.log.stateBefore, CardState.New);
  assert.equal(out.log.stabilityBefore, 0); // 空卡 stability 为 0
  assert.equal(out.log.rating, GRADE_TO_INT.good);
});

test("连续两次 Good 应提升 stability(记得更牢)", () => {
  const card = freshCard();
  const first = scheduleCard(card, "good", NOW);
  // 用第一次结果作为下一次输入,时间推进到它的到期日
  const next: SchedulableCard = {
    due: first.card.due,
    stability: first.card.stability,
    difficulty: first.card.difficulty,
    reps: first.card.reps,
    lapses: first.card.lapses,
    scheduledDays: first.card.scheduledDays,
    lastReview: first.card.lastReview,
    state: first.card.state,
  };
  const second = scheduleCard(next, "good", first.card.due);
  assert.ok(
    second.card.stability >= first.card.stability,
    "第二次 Good 后 stability 不应下降",
  );
});

test("Review 态下点 Again 应使 lapses 增加并进入 Relearning", () => {
  // 先把卡推到 Review 态:连续几次 Good
  let card = freshCard();
  let t = NOW;
  for (let i = 0; i < 3; i++) {
    const out = scheduleCard(card, "good", t);
    card = {
      due: out.card.due,
      stability: out.card.stability,
      difficulty: out.card.difficulty,
      reps: out.card.reps,
      lapses: out.card.lapses,
      scheduledDays: out.card.scheduledDays,
      lastReview: out.card.lastReview,
      state: out.card.state,
    };
    t = out.card.due;
  }
  assert.equal(card.state, CardState.Review, "三次 Good 后应进入 Review 态");

  const lapsed = scheduleCard(card, "again", t);
  assert.equal(lapsed.card.lapses, card.lapses + 1, "Again 应使 lapses+1");
  assert.equal(lapsed.card.state, CardState.Relearning, "Review 态点 Again 应进入 Relearning");
});

test("previewIntervals 返回四个评分且顺序合理", () => {
  const card = freshCard();
  const p = previewIntervals(card, NOW);
  assert.ok(p.again && p.hard && p.good && p.easy);
  assert.ok(
    p.again.due.getTime() <= p.easy.due.getTime(),
    "预览中 again 不应晚于 easy",
  );
});

test("retention 越高,Good 的间隔越短(复习越频繁)", () => {
  const card = freshCard();
  const loose = scheduleCard(card, "good", NOW, { retention: 0.8 });
  const strict = scheduleCard(card, "good", NOW, { retention: 0.95 });
  // 更高 retention 要求更频繁复习,所以间隔不应更长
  assert.ok(
    strict.card.due.getTime() <= loose.card.due.getTime(),
    "retention=0.95 的间隔不应长于 retention=0.8",
  );
});

test("状态枚举双向映射一致", () => {
  for (const s of [CardState.New, CardState.Learning, CardState.Review, CardState.Relearning]) {
    assert.equal(toPrismaState(toFsrsState(s)), s);
  }
});

test("isMastered 阈值在 21 天", () => {
  assert.equal(isMastered(20.9), false);
  assert.equal(isMastered(21), true);
  assert.equal(isMastered(60), true);
});

// ── 打卡连续天数 ──
test("computeStreak: 首次打卡 streak=1", () => {
  const r = computeStreak(null, 0, NOW);
  assert.equal(r.streak, 1);
  assert.equal(r.isNewDay, true);
});

test("computeStreak: 同一天再次复习 streak 不变", () => {
  const earlier = new Date("2026-06-18T01:00:00Z");
  const later = new Date("2026-06-18T20:00:00Z");
  const r = computeStreak(earlier, 5, later);
  assert.equal(r.streak, 5);
  assert.equal(r.isNewDay, false);
});

test("computeStreak: 隔天复习 streak+1", () => {
  const yesterday = new Date("2026-06-17T10:00:00Z");
  const today = new Date("2026-06-18T09:00:00Z");
  const r = computeStreak(yesterday, 5, today);
  assert.equal(r.streak, 6);
});

test("computeStreak: 断签后重置为 1", () => {
  const threeDaysAgo = new Date("2026-06-15T10:00:00Z");
  const today = new Date("2026-06-18T09:00:00Z");
  const r = computeStreak(threeDaysAgo, 5, today);
  assert.equal(r.streak, 1);
});
