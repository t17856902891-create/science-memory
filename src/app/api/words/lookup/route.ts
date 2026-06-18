// src/app/api/words/lookup/route.ts
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserId } from "@/lib/session";
import { lookupWord } from "@/lib/dictionary";

const schema = z.object({ term: z.string().min(1).max(80) });

export async function POST(req: NextRequest) {
  const userId = await getCurrentUserId();
  if (!userId) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "请输入有效的单词" }, { status: 400 });
  }

  const result = await lookupWord(parsed.data.term);
  return NextResponse.json(result);
}
