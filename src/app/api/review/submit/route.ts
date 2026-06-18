// src/app/api/review/submit/route.ts
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ReviewMode } from "@prisma/client";
import { getCurrentUserId } from "@/lib/session";
import { applyReview } from "@/lib/fsrs/scheduler";
import type { ReviewGrade } from "@/lib/fsrs/engine";

const schema = z.object({
  cardId: z.string().min(1),
  grade: z.enum(["again", "hard", "good", "easy"]),
  mode: z.enum(["FLASHCARD", "SPELLING", "CLOZE"]),
});

export async function POST(req: NextRequest) {
  const userId = await getCurrentUserId();
  if (!userId) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "评分参数错误" }, { status: 400 });
  }

  try {
    const result = await applyReview({
      userId,
      cardId: parsed.data.cardId,
      grade: parsed.data.grade as ReviewGrade,
      mode: parsed.data.mode as ReviewMode,
    });
    return NextResponse.json(result);
  } catch (e) {
    console.error("submit review failed", e);
    return NextResponse.json({ error: "提交失败" }, { status: 500 });
  }
}
