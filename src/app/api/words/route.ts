// src/app/api/words/route.ts
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Prisma, WordSource } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/session";
import { buildInitialCards } from "@/lib/cards";

const exampleSchema = z.object({ en: z.string(), zh: z.string().optional() });

const createSchema = z.object({
  term: z.string().min(1).max(80),
  phonetic: z.string().max(120).nullish(),
  audioUrl: z.string().url().max(500).nullish(),
  definition: z.string().min(1, "中文释义不能为空").max(2000),
  partOfSpeech: z.string().max(40).nullish(),
  examples: z.array(exampleSchema).max(10).default([]),
  userContext: z.string().max(2000).nullish(),
  tags: z.array(z.string().min(1).max(40)).max(12).default([]),
});

// ── GET /api/words?tag=&state=&q= ──────────────────────────────
export async function GET(req: NextRequest) {
  const userId = await getCurrentUserId();
  if (!userId) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim();
  const tag = searchParams.get("tag")?.trim();

  const where: Prisma.WordWhereInput = { userId, isArchived: false };
  if (q) {
    where.OR = [
      { term: { contains: q, mode: "insensitive" } },
      { definition: { contains: q, mode: "insensitive" } },
    ];
  }
  if (tag) where.tags = { some: { tag: { name: tag } } };

  const words = await prisma.word.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      tags: { include: { tag: true } },
      cards: { select: { direction: true, state: true, stability: true, due: true } },
    },
    take: 200,
  });

  return NextResponse.json({ words });
}

// ── POST /api/words ────────────────────────────────────────────
export async function POST(req: NextRequest) {
  const userId = await getCurrentUserId();
  if (!userId) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "数据格式错误" },
      { status: 400 },
    );
  }
  const data = parsed.data;
  const term = data.term.trim().toLowerCase();

  // 重复校验
  const existing = await prisma.word.findUnique({
    where: { userId_term: { userId, term } },
    select: { id: true },
  });
  if (existing) {
    return NextResponse.json({ error: `单词 "${term}" 已存在` }, { status: 409 });
  }

  try {
    const word = await prisma.$transaction(async (tx) => {
      // 1) 创建单词
      const w = await tx.word.create({
        data: {
          userId,
          term,
          phonetic: data.phonetic ?? null,
          audioUrl: data.audioUrl ?? null,
          definition: data.definition,
          partOfSpeech: data.partOfSpeech ?? null,
          examples: data.examples as unknown as Prisma.InputJsonValue,
          userContext: data.userContext ?? null,
          source: WordSource.MANUAL,
        },
      });

      // 2) 生成两张方向卡(双向独立调度)
      await tx.card.createMany({ data: buildInitialCards(w.id, userId) });

      // 3) upsert 标签并关联
      for (const name of data.tags) {
        const tag = await tx.tag.upsert({
          where: { userId_name: { userId, name } },
          update: {},
          create: { userId, name },
        });
        await tx.tagsOnWords.create({ data: { wordId: w.id, tagId: tag.id } });
      }

      return w;
    });

    return NextResponse.json({ word }, { status: 201 });
  } catch (e) {
    console.error("create word failed", e);
    return NextResponse.json({ error: "保存失败,请重试" }, { status: 500 });
  }
}
