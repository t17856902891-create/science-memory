// src/app/api/settings/route.ts
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const userId = await getCurrentUserId();
  if (!userId) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { retention: true, dailyNewLimit: true, dailyReviewLimit: true },
  });
  return NextResponse.json(user);
}

const patchSchema = z.object({
  retention: z.number().min(0.8).max(0.97).optional(),
  dailyNewLimit: z.number().int().min(0).max(200).optional(),
  dailyReviewLimit: z.number().int().min(10).max(1000).optional(),
});

export async function PATCH(req: NextRequest) {
  const userId = await getCurrentUserId();
  if (!userId) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "参数超出允许范围" }, { status: 400 });
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data: parsed.data,
    select: { retention: true, dailyNewLimit: true, dailyReviewLimit: true },
  });
  return NextResponse.json(user);
}
