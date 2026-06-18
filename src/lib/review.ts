// src/lib/review.ts
// 复习相关的共享类型与小工具(供 Phase 3 UI 使用)。

export type ReviewGrade = "again" | "hard" | "good" | "easy";
export type ReviewMode = "FLASHCARD" | "SPELLING" | "CLOZE";

export interface QueueCard {
  cardId: string;
  wordId: string;
  direction: "EN_TO_ZH" | "ZH_TO_EN";
  state: "New" | "Learning" | "Review" | "Relearning";
  term: string;
  phonetic: string | null;
  audioUrl: string | null;
  definition: string;
  partOfSpeech: string | null;
  examples: { en: string; zh?: string }[];
  userContext: string | null;
}

export const GRADE_LABELS: Record<ReviewGrade, string> = {
  again: "忘记",
  hard: "困难",
  good: "良好",
  easy: "简单",
};

export const GRADE_KEYS: Record<string, ReviewGrade> = {
  "1": "again",
  "2": "hard",
  "3": "good",
  "4": "easy",
};

// 语境填空:把句子里出现的目标词挖空。大小写不敏感,处理词形小变化(复数/过去式的常见后缀)。
export function blankOutTerm(
  sentence: string,
  term: string,
): { masked: string; found: boolean } {
  if (!sentence || !term) return { masked: sentence, found: false };

  // 匹配 term 本身及常见词形(term, terms, termed, terming, termes...)
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`\\b${escaped}(s|es|ed|ing|d)?\\b`, "gi");

  let found = false;
  const masked = sentence.replace(pattern, (m) => {
    found = true;
    // 用与原词等长的下划线,保留首字母作为提示
    const hint = m[0];
    return `${hint}${"_".repeat(Math.max(2, m.length - 1))}`;
  });

  return { masked, found };
}

// 拼写判定:忽略首尾空格与大小写
export function checkSpelling(input: string, term: string): boolean {
  return input.trim().toLowerCase() === term.trim().toLowerCase();
}

// 会话中给每张卡随机分配一种模式(可按需调整权重)。
// New/Learning 态偏向闪卡(先认识),Review 态偏向拼写/填空(主动回忆)。
export function pickMode(state: QueueCard["state"]): ReviewMode {
  if (state === "New" || state === "Learning") {
    // 新词以闪卡为主,偶尔填空
    return Math.random() < 0.8 ? "FLASHCARD" : "CLOZE";
  }
  const r = Math.random();
  if (r < 0.4) return "FLASHCARD";
  if (r < 0.75) return "SPELLING";
  return "CLOZE";
}
