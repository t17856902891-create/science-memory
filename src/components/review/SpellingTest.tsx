// src/components/review/SpellingTest.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import {
  checkSpelling,
  GRADE_KEYS,
  type QueueCard,
  type ReviewGrade,
} from "@/lib/review";
import GradeButtons from "./GradeButtons";
import AudioButton from "./AudioButton";

// 拼写测试:给中文释义(及发音),用户键盘拼写完整单词。
// 回车判定;拼对默认 good、拼错默认 again,用户仍可用 1-4 微调。
export default function SpellingTest({
  card,
  onGrade,
  disabled,
}: {
  card: QueueCard;
  onGrade: (g: ReviewGrade) => void;
  disabled?: boolean;
}) {
  const [value, setValue] = useState("");
  const [checked, setChecked] = useState(false);
  const [correct, setCorrect] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setValue("");
    setChecked(false);
    setCorrect(false);
    // 自动聚焦输入框
    const t = setTimeout(() => inputRef.current?.focus(), 50);
    return () => clearTimeout(t);
  }, [card.cardId]);

  function check() {
    const ok = checkSpelling(value, card.term);
    setCorrect(ok);
    setChecked(true);
  }

  // 判定后:1-4 评分(此时输入框已失焦,交由全局)
  useEffect(() => {
    if (!checked) return;
    function onKey(e: KeyboardEvent) {
      if (GRADE_KEYS[e.key]) {
        const el = document.activeElement;
        if (el instanceof HTMLInputElement) return; // 仍在输入框则忽略
        e.preventDefault();
        if (!disabled) onGrade(GRADE_KEYS[e.key]);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [checked, disabled, onGrade]);

  return (
    <div className="space-y-4">
      <div className="rounded-card border border-line bg-white px-6 py-8 text-center shadow-card">
        <p className="text-[12px] uppercase tracking-wide text-ink-faint">拼出这个词</p>
        {card.partOfSpeech && (
          <p className="mt-3 text-[13px] text-ink-faint">{card.partOfSpeech}</p>
        )}
        <p className="mt-1 font-display text-2xl font-semibold text-ink">
          {card.definition}
        </p>

        {card.audioUrl && (
          <div className="mt-4 flex justify-center">
            <AudioButton url={card.audioUrl} autoPlay label="再听一次" />
          </div>
        )}

        <div className="mx-auto mt-6 max-w-sm">
          <input
            ref={inputRef}
            value={value}
            disabled={checked}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !checked && value.trim()) {
                e.preventDefault();
                check();
              }
            }}
            placeholder="输入单词后按回车"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            className={`field text-center font-mono text-lg ${
              checked
                ? correct
                  ? "border-ok bg-ok/5 text-ok"
                  : "border-clay bg-clay/5 text-clay"
                : ""
            }`}
          />
        </div>

        {/* 判定结果 */}
        {checked && (
          <div className="mt-4">
            {correct ? (
              <p className="text-[14px] font-medium text-ok">✓ 拼写正确</p>
            ) : (
              <p className="text-[14px] text-clay">
                ✗ 正确拼写是{" "}
                <span className="font-mono font-semibold">{card.term}</span>
              </p>
            )}
            {card.phonetic && (
              <p className="mt-1 font-mono text-[12px] text-ink-faint">{card.phonetic}</p>
            )}
          </div>
        )}
      </div>

      {!checked ? (
        <button
          className="btn-primary w-full"
          onClick={check}
          disabled={!value.trim()}
        >
          检查 (回车)
        </button>
      ) : (
        <>
          <p className="text-center text-[12px] text-ink-faint">
            {correct ? "默认「良好」,也可按 1–4 调整" : "默认「忘记」,也可按 1–4 调整"}
          </p>
          <GradeButtons onGrade={onGrade} disabled={disabled} />
        </>
      )}
    </div>
  );
}
