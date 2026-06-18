// src/app/api/review/undo/route.ts
import { NextResponse } from "next/server";
import { getCurrentUserId } from "@/lib/session";
import { undoLastReview } from "@/lib/fsrs/scheduler";

export async function POST() {
  const userId = await getCurrentUserId();
  if (!userId) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const result = await undoLastReview(userId);
  if (!result.undone) {
    return NextResponse.json({ error: "没有可撤销的复习" }, { status: 400 });
  }
  return NextResponse.json(result);
}
