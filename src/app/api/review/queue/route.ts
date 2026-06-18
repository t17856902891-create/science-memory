// src/app/api/review/queue/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserId } from "@/lib/session";
import { getDueCards } from "@/lib/fsrs/scheduler";

export const dynamic = "force-dynamic";

// GET /api/review/queue?tag=工作邮件
export async function GET(req: NextRequest) {
  const userId = await getCurrentUserId();
  if (!userId) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const tag = new URL(req.url).searchParams.get("tag");
  const cards = await getDueCards({ userId, tag });
  return NextResponse.json({ cards, count: cards.length });
}
