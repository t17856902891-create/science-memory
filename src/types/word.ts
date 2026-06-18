// src/types/word.ts

export interface Example {
  en: string;
  zh?: string;
}

// 词典查询返回的归一化结构(前端录入表单据此预填)
export interface LookupResult {
  term: string;
  phonetic: string | null;
  audioUrl: string | null;
  partOfSpeech: string | null;
  definition: string; // 中文释义(翻译 API 兜底,可能为空字符串)
  englishDefinition: string | null; // 英英释义(保留作参考)
  examples: Example[];
  // 数据来源透明化,便于前端提示"中文释义来自机器翻译,请校对"
  meta: {
    dictionaryHit: boolean;
    translationProvider: "baidu" | "youdao" | "none";
    translationHit: boolean;
  };
}
