// src/lib/dictionary.ts
// 调 Free Dictionary API 抓 音标/音频/词性/例句/英英释义,
// 再用 translate.ts 把英英释义翻成中文兜底。全部归一化成 LookupResult。

import type { Example, LookupResult } from "@/types/word";
import { translateToZh, currentTranslateProvider } from "@/lib/translate";

interface DictPhonetic {
  text?: string;
  audio?: string;
}
interface DictDefinition {
  definition: string;
  example?: string;
}
interface DictMeaning {
  partOfSpeech: string;
  definitions: DictDefinition[];
}
interface DictEntry {
  word: string;
  phonetic?: string;
  phonetics?: DictPhonetic[];
  meanings?: DictMeaning[];
}

function pickPhonetic(entry: DictEntry): { text: string | null; audio: string | null } {
  let text = entry.phonetic ?? null;
  let audio: string | null = null;
  for (const p of entry.phonetics ?? []) {
    if (!text && p.text) text = p.text;
    if (!audio && p.audio) audio = p.audio.startsWith("//") ? `https:${p.audio}` : p.audio;
  }
  return { text, audio };
}

export async function lookupWord(rawTerm: string): Promise<LookupResult> {
  const term = rawTerm.trim().toLowerCase();
  const provider = currentTranslateProvider();

  const empty: LookupResult = {
    term,
    phonetic: null,
    audioUrl: null,
    partOfSpeech: null,
    definition: "",
    englishDefinition: null,
    examples: [],
    meta: { dictionaryHit: false, translationProvider: provider, translationHit: false },
  };

  let entries: DictEntry[] | null = null;
  try {
    const res = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(term)}`,
      { signal: AbortSignal.timeout(7000), headers: { Accept: "application/json" } },
    );
    if (res.ok) entries = (await res.json()) as DictEntry[];
  } catch {
    entries = null;
  }

  if (!entries || !Array.isArray(entries) || entries.length === 0) {
    // 词典没命中:仍尝试直接翻译这个词,给用户一个起点
    const t = await translateToZh(term);
    return {
      ...empty,
      definition: t.text ?? "",
      meta: { dictionaryHit: false, translationProvider: provider, translationHit: t.hit },
    };
  }

  const entry = entries[0];
  const { text: phonetic, audio } = pickPhonetic(entry);

  const firstMeaning = entry.meanings?.[0];
  const partOfSpeech = firstMeaning?.partOfSpeech ?? null;
  const englishDefinition = firstMeaning?.definitions?.[0]?.definition ?? null;

  // 收集 1-2 句例句
  const examples: Example[] = [];
  for (const m of entry.meanings ?? []) {
    for (const d of m.definitions ?? []) {
      if (d.example) examples.push({ en: d.example });
      if (examples.length >= 2) break;
    }
    if (examples.length >= 2) break;
  }

  // 中文释义:优先翻译"英英释义",信息密度比翻译单词本身更高
  const toTranslate = englishDefinition ?? term;
  const t = await translateToZh(toTranslate);

  return {
    term: entry.word ?? term,
    phonetic,
    audioUrl: audio,
    partOfSpeech,
    definition: t.text ?? "",
    englishDefinition,
    examples,
    meta: {
      dictionaryHit: true,
      translationProvider: provider,
      translationHit: t.hit,
    },
  };
}
