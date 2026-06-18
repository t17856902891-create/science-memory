// src/components/SettingsForm.tsx
"use client";

import { useEffect, useState } from "react";

interface Settings {
  retention: number;
  dailyNewLimit: number;
  dailyReviewLimit: number;
}

export default function SettingsForm() {
  const [s, setS] = useState<Settings | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => setS(d))
      .catch(() => setMsg("加载失败"));
  }, []);

  async function save() {
    if (!s) return;
    setSaving(true);
    setMsg("");
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(s),
      });
      if (res.ok) setMsg("已保存");
      else {
        const d = await res.json();
        setMsg(d.error ?? "保存失败");
      }
    } catch {
      setMsg("网络异常");
    } finally {
      setSaving(false);
    }
  }

  if (!s) return <p className="text-[14px] text-ink-faint">加载中…</p>;

  return (
    <div className="max-w-lg space-y-6 rounded-card border border-line bg-white p-5 shadow-card">
      {/* 目标记忆保持率 */}
      <div>
        <label className="label">目标记忆保持率:{Math.round(s.retention * 100)}%</label>
        <input
          type="range"
          min={80}
          max={97}
          value={Math.round(s.retention * 100)}
          onChange={(e) => setS({ ...s, retention: Number(e.target.value) / 100 })}
          className="w-full accent-ink"
        />
        <p className="mt-1.5 text-[12px] text-ink-faint">
          越高,复习越频繁、记得越牢,但每天的复习量也越大。推荐 90%。
        </p>
      </div>

      {/* 每日新词上限 */}
      <div>
        <label className="label" htmlFor="newLimit">
          每日新词上限
        </label>
        <input
          id="newLimit"
          type="number"
          min={0}
          max={200}
          value={s.dailyNewLimit}
          onChange={(e) => setS({ ...s, dailyNewLimit: Number(e.target.value) })}
          className="field max-w-[140px]"
        />
        <p className="mt-1.5 text-[12px] text-ink-faint">
          每天最多引入多少个新词进入学习。设 0 则只复习不学新词。
        </p>
      </div>

      {/* 每日复习上限 */}
      <div>
        <label className="label" htmlFor="reviewLimit">
          每日复习上限
        </label>
        <input
          id="reviewLimit"
          type="number"
          min={10}
          max={1000}
          value={s.dailyReviewLimit}
          onChange={(e) => setS({ ...s, dailyReviewLimit: Number(e.target.value) })}
          className="field max-w-[140px]"
        />
        <p className="mt-1.5 text-[12px] text-ink-faint">
          单日到期卡积压过多时,一次会话最多复习多少张。
        </p>
      </div>

      <div className="flex items-center gap-3 pt-1">
        <button className="btn-primary" onClick={save} disabled={saving}>
          {saving ? "保存中…" : "保存设置"}
        </button>
        {msg && <span className="text-[13px] text-ink-soft">{msg}</span>}
      </div>
    </div>
  );
}
