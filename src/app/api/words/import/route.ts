// src/app/api/words/import/route.ts
// CSV 批量导入。前端用 papaparse 解析后,把行数组 POST 过来;
// 这里逐行建 Word + 两张 Card,跳过重复与空行,返回成功/跳过/失败计数。

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Prisma, WordSource } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/session";
import { buildInitialCards } from "@/lib/cards";

const rowSchema = z.object({
  term: z.string().min(1).max(80),
  definition: z.string().min(1).max(2000),
  example: z.string().max(2000).optional().default(""),
  userContext: z.string().max(2000).optional().default(""),
  tags: z.string().max(200).optional().default(""), // 逗号/分号分隔
});

const bodySchema = z.object({ rows: z.array(rowSchema).min(1).max(1000) });

export async function POST(req: NextRequest) {
  const userId = await getCurrentUserId();
  if (!userId) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "CSV 数据格式错误" }, { status: 400 });
  }

  let created = 0;
  let skipped = 0;
  let failed = 0;
  const errors: string[] = [];

  // 预取已存在的词,减少重复查询
  const terms = Array.from(
    new Set(parsed.data.rows.map((r) => r.term.trim().toLowerCase())),
  );
  const existing = await prisma.word.findMany({
    where: { userId, term: { in: terms } },
    select: { term: true },
  });
  const existingSet = new Set(existing.map((e) => e.term));

  for (const row of parsed.data.rows) {
    const term = row.term.trim().toLowerCase();
    if (existingSet.has(term)) {
      skipped++;
      continue;
    }
    existingSet.add(term); // 同一批内去重

    const examples = row.example.trim() ? [{ en: row.example.trim() }] : [];
    const tagNames = row.tags
      .split(/[,，;；]/)
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 12);

    try {
      await prisma.$transaction(async (tx) => {
        const w = await tx.word.create({
          data: {
            userId,
            term,
            definition: row.definition.trim(),
            userContext: row.userContext.trim() || null,
            examples: examples as unknown as Prisma.InputJsonValue,
            source: WordSource.CSV_IMPORT,
          },
        });
        await tx.card.createMany({ data: buildInitialCards(w.id, userId) });
        for (const name of tagNames) {
          const tag = await tx.tag.upsert({
            where: { userId_name: { userId, name } },
            update: {},
            create: { userId, name },
          });
          await tx.tagsOnWords.create({ data: { wordId: w.id, tagId: tag.id } });
        }
      });
      created++;
    } catch (e) {
      failed++;
      if (errors.length < 10) errors.push(`${term}: 写入失败`);
      console.error("import row failed", term, e);
    }
  }

  return NextResponse.json({ created, skipped, failed, errors });
}
