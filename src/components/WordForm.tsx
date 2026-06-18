// src/components/WordForm.tsx
"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Example, LookupResult } from "@/types/word";

interface FormState {
  term: string;
  phonetic: string;
  audioUrl: string;
  partOfSpeech: string;
  definition: string;
  englishDefinition: string;
  examples: Example[];
  userContext: string;
  tags: string[];
}

const emptyForm: FormState = {
  term: "",
  phonetic: "",
  audioUrl: "",
  partOfSpeech: "",
  definition: "",
  englishDefinition: "",
  examples: [],
  userContext: "",
  tags: [],
};

export default function WordForm() {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(emptyForm);
  const [looked, setLooked] = useState(false); // 是否已查过词典(决定显示详细字段)
  const [lookupMeta, setLookupMeta] = useState<LookupResult["meta"] | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [msg, setMsg] = useState<{ kind: "error" | "ok"; text: string } | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleLookup() {
    const term = form.term.trim();
    if (!term) return;
    setLoading(true);
    setMsg(null);
    try {
      const res = await fetch("/api/words/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ term }),
      });
      const data = (await res.json()) as LookupResult | { error: string };
      if (!res.ok || "error" in data) {
        setMsg({ kind: "error", text: ("error" in data && data.error) || "查询失败" });
        return;
      }
      setForm((f) => ({
        ...f,
        term: data.term,
        phonetic: data.phonetic ?? "",
        audioUrl: data.audioUrl ?? "",
        partOfSpeech: data.partOfSpeech ?? "",
        definition: data.definition ?? "",
        englishDefinition: data.englishDefinition ?? "",
        examples: data.examples ?? [],
      }));
      setLookupMeta(data.meta);
      setLooked(true);
      if (!data.meta.dictionaryHit) {
        setMsg({
          kind: "error",
          text: "词典没找到这个词,请手动填写释义和例句。",
        });
      }
    } catch {
      setMsg({ kind: "error", text: "网络异常,请重试" });
    } finally {
      setLoading(false);
    }
  }

  function playAudio() {
    if (!form.audioUrl) return;
    audioRef.current?.play().catch(() => {});
  }

  function addTag() {
    const t = tagInput.trim();
    if (!t) return;
    if (!form.tags.includes(t)) update("tags", [...form.tags, t]);
    setTagInput("");
  }

  function updateExample(i: number, en: string) {
    const next = [...form.examples];
    next[i] = { ...next[i], en };
    update("examples", next);
  }
  function removeExample(i: number) {
    update("examples", form.examples.filter((_, idx) => idx !== i));
  }
  function addExample() {
    update("examples", [...form.examples, { en: "" }]);
  }

  async function handleSave() {
    if (!form.term.trim() || !form.definition.trim()) {
      setMsg({ kind: "error", text: "单词和中文释义都不能为空" });
      return;
    }
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/words", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          term: form.term.trim(),
          phonetic: form.phonetic.trim() || null,
          audioUrl: form.audioUrl.trim() || null,
          partOfSpeech: form.partOfSpeech.trim() || null,
          definition: form.definition.trim(),
          examples: form.examples.filter((e) => e.en.trim()),
          userContext: form.userContext.trim() || null,
          tags: form.tags,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ kind: "error", text: data.error ?? "保存失败" });
        return;
      }
      setMsg({ kind: "ok", text: `已保存 "${form.term.trim()}",生成 2 张复习卡。` });
      setForm(emptyForm);
      setLooked(false);
      setLookupMeta(null);
      router.refresh();
    } catch {
      setMsg({ kind: "error", text: "网络异常,请重试" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* 单词输入 + 查询 */}
      <div>
        <label className="label" htmlFor="term">
          英文单词
        </label>
        <div className="flex gap-2">
          <input
            id="term"
            className="field font-mono"
            placeholder="例如 subtle"
            value={form.term}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            onChange={(e) => update("term", e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleLookup();
              }
            }}
          />
          <button
            className="btn-primary shrink-0"
            onClick={handleLookup}
            disabled={loading || !form.term.trim()}
          >
            {loading ? "查询中…" : "自动补全"}
          </button>
        </div>
      </div>

      {msg && (
        <div
          className={`rounded-card border px-3.5 py-2.5 text-[13px] ${
            msg.kind === "error"
              ? "border-clay/30 bg-clay/5 text-clay"
              : "border-ok/30 bg-ok/5 text-ok"
          }`}
        >
          {msg.text}
        </div>
      )}

      {looked && (
        <div className="space-y-5 rounded-card border border-line bg-sage-50/40 p-5">
          {/* 翻译来源提示 */}
          {lookupMeta && (
            <p className="text-[12px] text-ink-faint">
              {lookupMeta.dictionaryHit ? "音标/发音/例句来自词典。" : "词典未命中。"}{" "}
              {lookupMeta.translationProvider === "none"
                ? "未配置翻译服务,中文释义请手填。"
                : lookupMeta.translationHit
                  ? "中文释义为机器翻译,请校对后保存。"
                  : "翻译失败,中文释义请手填。"}
            </p>
          )}

          {/* 音标 + 发音 + 词性 */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div>
              <label className="label">音标</label>
              <input
                className="field font-mono"
                value={form.phonetic}
                placeholder="/ˈsʌt.əl/"
                onChange={(e) => update("phonetic", e.target.value)}
              />
            </div>
            <div>
              <label className="label">词性</label>
              <input
                className="field"
                value={form.partOfSpeech}
                placeholder="adj."
                onChange={(e) => update("partOfSpeech", e.target.value)}
              />
            </div>
            <div className="flex items-end">
              {form.audioUrl ? (
                <button type="button" className="btn-ghost w-full" onClick={playAudio}>
                  ▶ 播放发音
                </button>
              ) : (
                <span className="py-2.5 text-[13px] text-ink-faint">无发音音频</span>
              )}
              {form.audioUrl && <audio ref={audioRef} src={form.audioUrl} preload="none" />}
            </div>
          </div>

          {/* 中文释义 */}
          <div>
            <label className="label">中文释义 *</label>
            <textarea
              className="field min-h-[64px] resize-y"
              value={form.definition}
              placeholder="微妙的;不易察觉的"
              onChange={(e) => update("definition", e.target.value)}
            />
            {form.englishDefinition && (
              <p className="mt-1.5 text-[12px] text-ink-faint">
                英英参考:{form.englishDefinition}
              </p>
            )}
          </div>

          {/* 例句 */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="label mb-0">例句</span>
              <button
                type="button"
                onClick={addExample}
                className="text-[12px] text-sage-600 hover:underline"
              >
                + 加一句
              </button>
            </div>
            <div className="space-y-2">
              {form.examples.length === 0 && (
                <p className="text-[13px] text-ink-faint">暂无例句,可点上方添加。</p>
              )}
              {form.examples.map((ex, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    className="field"
                    value={ex.en}
                    placeholder="A subtle change in tone."
                    onChange={(e) => updateExample(i, e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => removeExample(i)}
                    className="shrink-0 px-2 text-ink-faint hover:text-clay"
                    aria-label="删除例句"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* ⭐ 真实语境 */}
          <div>
            <label className="label">你遇到它时的语境(记忆关键)</label>
            <textarea
              className="field min-h-[64px] resize-y"
              value={form.userContext}
              placeholder="例如:在客户邮件里——'there's a subtle difference between the two parts'"
              onChange={(e) => update("userContext", e.target.value)}
            />
          </div>

          {/* 标签 */}
          <div>
            <label className="label">标签</label>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {form.tags.map((t) => (
                <span key={t} className="chip">
                  {t}
                  <button
                    type="button"
                    onClick={() => update("tags", form.tags.filter((x) => x !== t))}
                    className="text-ink-faint hover:text-clay"
                    aria-label={`移除标签 ${t}`}
                  >
                    ✕
                  </button>
                </span>
              ))}
            </div>
            <input
              className="field"
              value={tagInput}
              placeholder="如「工作邮件」「雅思阅读」,回车添加"
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addTag();
                }
              }}
            />
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button className="btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? "保存中…" : "保存单词"}
            </button>
            <button
              className="btn-ghost"
              onClick={() => {
                setForm(emptyForm);
                setLooked(false);
                setLookupMeta(null);
                setMsg(null);
              }}
            >
              清空
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
