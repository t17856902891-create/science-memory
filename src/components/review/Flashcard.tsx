// src/components/review/Flashcard.tsx
"use client";

import { useEffect, useState } from "react";
import { GRADE_KEYS, type QueueCard, type ReviewGrade } from "@/lib/review";
import GradeButtons from "./GradeButtons";
import AudioButton from "./AudioButton";

// 闪卡:看英文想中文(EN_TO_ZH)或看中文想英文(ZH_TO_EN)。
// 空格翻转;翻转后 1/2/3/4 评分。
export default function Flashcard({
  card,
  onGrade,
  disabled,
}: {
  card: QueueCard;
  onGrade: (g: ReviewGrade) => void;
  disabled?: boolean;
}) {
  const [flipped, setFlipped] = useState(false);
  const showEnglishFirst = card.direction === "EN_TO_ZH";

  // 卡片切换时复位
  useEffect(() => {
    setFlipped(false);
  }, [card.cardId]);

  // 键盘:空格翻转;翻面后 1-4 评分;P 播放发音
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.repeat) return;
      if (e.code === "Space") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped && GRADE_KEYS[e.key]) {
        e.preventDefault();
        if (!disabled) onGrade(GRADE_KEYS[e.key]);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flipped, disabled, onGrade]);

  return (
    <div className="space-y-4">
      <button
        onClick={() => setFlipped((f) => !f)}
        className="flex min-h-[260px] w-full flex-col items-center justify-center rounded-card border border-line bg-white px-6 py-10 text-center shadow-card transition hover:shadow-lift"
      >
        {/* 正面 */}
        {showEnglishFirst ? (
          <>
            <span className="font-display text-4xl font-semibold text-ink">
              {card.term}
            </span>
            {card.phonetic && (
              <span className="mt-2 font-mono text-[14px] text-ink-faint">
                {card.phonetic}
              </span>
            )}
          </>
        ) : (
          <>
            {card.partOfSpeech && (
              <span className="mb-1 text-[13px] text-ink-faint">{card.partOfSpeech}</span>
            )}
            <span className="font-display text-[26px] font-semibold leading-snug text-ink">
              {card.definition}
            </span>
          </>
        )}

        {/* 背面(翻转后显示) */}
        {flipped && (
          <div className="mt-6 w-full border-t border-line pt-5">
            {showEnglishFirst ? (
              <>
                {card.partOfSpeech && (
                  <p className="text-[13px] text-ink-faint">{card.partOfSpeech}</p>
                )}
                <p className="mt-0.5 text-xl text-ink">{card.definition}</p>
              </>
            ) : (
              <>
                <p className="font-display text-3xl font-semibold text-ink">{card.term}</p>
                {card.phonetic && (
                  <p className="mt-1 font-mono text-[13px] text-ink-faint">
                    {card.phonetic}
                  </p>
                )}
              </>
            )}
            {card.userContext && (
              <p className="mx-auto mt-4 max-w-md text-[13px] italic text-ink-soft">
                “{card.userContext}”
              </p>
            )}
            {!card.userContext && card.examples[0] && (
              <p className="mx-auto mt-4 max-w-md text-[13px] italic text-ink-soft">
                {card.examples[0].en}
              </p>
            )}
          </div>
        )}

        <span className="mt-6 text-[12px] text-ink-faint">
          {flipped ? "想清楚了吗?用下方按钮或 1–4 评分" : "点击或按 空格 翻面"}
        </span>
      </button>

      {card.audioUrl && (
        <div className="flex justify-center">
          <AudioButton url={card.audioUrl} />
        </div>
      )}

      {flipped ? (
        <GradeButtons onGrade={onGrade} disabled={disabled} />
      ) : (
        <button onClick={() => setFlipped(true)} className="btn-ghost w-full">
          显示答案 (空格)
        </button>
      )}
    </div>
  );
}
