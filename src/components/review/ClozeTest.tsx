// src/components/review/ClozeTest.tsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  blankOutTerm,
  checkSpelling,
  GRADE_KEYS,
  type QueueCard,
  type ReviewGrade,
} from "@/lib/review";
import GradeButtons from "./GradeButtons";
import AudioButton from "./AudioButton";

// 语境填空:优先用用户录入的真实语境,其次用例句。挖空目标词,结合语境回忆。
// 若都没有可用句子(挖不出空),退化为"看释义拼写"。
export default function ClozeTest({
  card,
  onGrade,
  disabled,
}: {
  card: QueueCard;
  onGrade: (g: ReviewGrade) => void;
  disabled?: boolean;
}) {
  // 选句:userContext 优先,再例句
  const source = useMemo(() => {
    const candidates = [card.userContext, ...card.examples.map((e) => e.en)].filter(
      Boolean,
    ) as string[];
    for (const s of candidates) {
      const r = blankOutTerm(s, card.term);
      if (r.found) return { sentence: s, masked: r.masked };
    }
    return null; // 无可用语境
  }, [card]);

  const [value, setValue] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [correct, setCorrect] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setValue("");
    setRevealed(false);
    setCorrect(false);
    const t = setTimeout(() => inputRef.current?.focus(), 50);
    return () => clearTimeout(t);
  }, [card.cardId]);

  function reveal() {
    setCorrect(checkSpelling(value, card.term));
    setRevealed(true);
  }

  useEffect(() => {
    if (!revealed) return;
    function onKey(e: KeyboardEvent) {
      if (GRADE_KEYS[e.key]) {
        const el = document.activeElement;
        if (el instanceof HTMLInputElement) return;
        e.preventDefault();
        if (!disabled) onGrade(GRADE_KEYS[e.key]);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [revealed, disabled, onGrade]);

  // 高亮:把答案在原句中替换出来
  const revealedSentence = useMemo(() => {
    if (!source) return null;
    return source.sentence;
  }, [source]);

  return (
    <div className="space-y-4">
      <div className="rounded-card border border-line bg-white px-6 py-8 shadow-card">
        <p className="text-center text-[12px] uppercase tracking-wide text-ink-faint">
          {source ? "结合语境,填出缺少的词" : "回忆这个词(无语境句)"}
        </p>

        {source ? (
          <p className="mt-5 text-center font-display text-xl leading-relaxed text-ink">
            {revealed ? (
              <RevealedSentence
                sentence={revealedSentence!}
                term={card.term}
                correct={correct}
              />
            ) : (
              source.masked
            )}
          </p>
        ) : (
          // 退化:显示释义
          <p className="mt-5 text-center font-display text-xl text-ink">
            {card.definition}
          </p>
        )}

        {/* 提示:释义 + 发音(填空时给中文释义作为线索) */}
        {!revealed && source && (
          <p className="mt-3 text-center text-[13px] text-ink-soft">
            提示:{card.definition}
          </p>
        )}

        {card.audioUrl && revealed && (
          <div className="mt-4 flex justify-center">
            <AudioButton url={card.audioUrl} label="发音" />
          </div>
        )}

        <div className="mx-auto mt-6 max-w-sm">
          <input
            ref={inputRef}
            value={value}
            disabled={revealed}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !revealed && value.trim()) {
                e.preventDefault();
                reveal();
              }
            }}
            placeholder="输入后按回车"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            className={`field text-center font-mono text-lg ${
              revealed
                ? correct
                  ? "border-ok bg-ok/5 text-ok"
                  : "border-clay bg-clay/5 text-clay"
                : ""
            }`}
          />
        </div>

        {revealed && (
          <div className="mt-4 text-center">
            {correct ? (
              <p className="text-[14px] font-medium text-ok">✓ 正确</p>
            ) : (
              <p className="text-[14px] text-clay">
                ✗ 答案:<span className="font-mono font-semibold">{card.term}</span>
              </p>
            )}
          </div>
        )}
      </div>

      {!revealed ? (
        <button className="btn-primary w-full" onClick={reveal} disabled={!value.trim()}>
          揭晓 (回车)
        </button>
      ) : (
        <>
          <p className="text-center text-[12px] text-ink-faint">按 1–4 评分</p>
          <GradeButtons onGrade={onGrade} disabled={disabled} />
        </>
      )}
    </div>
  );
}

// 揭晓时把目标词在原句里高亮
function RevealedSentence({
  sentence,
  term,
  correct,
}: {
  sentence: string;
  term: string;
  correct: boolean;
}) {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = sentence.split(new RegExp(`(\\b${escaped}(?:s|es|ed|ing|d)?\\b)`, "i"));
  return (
    <>
      {parts.map((p, i) =>
        new RegExp(`^${escaped}(?:s|es|ed|ing|d)?$`, "i").test(p) ? (
          <span
            key={i}
            className={`rounded px-1 font-semibold ${
              correct ? "bg-ok/15 text-ok" : "bg-clay/15 text-clay"
            }`}
          >
            {p}
          </span>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}
