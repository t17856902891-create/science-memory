// src/components/CsvImport.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Papa from "papaparse";

interface Row {
  term: string;
  definition: string;
  example?: string;
  userContext?: string;
  tags?: string;
}

interface ImportResult {
  created: number;
  skipped: number;
  failed: number;
  errors: string[];
}

export default function CsvImport() {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>([]);
  const [fileName, setFileName] = useState("");
  const [parseError, setParseError] = useState("");
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);

  function handleFile(file: File) {
    setParseError("");
    setResult(null);
    setFileName(file.name);
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim().toLowerCase(),
      complete: (res) => {
        const parsed: Row[] = [];
        for (const r of res.data) {
          // 容错:支持中英文表头别名
          const term = r["term"] ?? r["单词"] ?? r["word"] ?? "";
          const definition = r["definition"] ?? r["释义"] ?? r["meaning"] ?? "";
          const example = r["example"] ?? r["例句"] ?? "";
          const userContext = r["context"] ?? r["语境"] ?? "";
          const tags = r["tags"] ?? r["标签"] ?? "";
          if (term.trim() && definition.trim()) {
            parsed.push({
              term: term.trim(),
              definition: definition.trim(),
              example: example.trim(),
              userContext: userContext.trim(),
              tags: tags.trim(),
            });
          }
        }
        if (parsed.length === 0) {
          setParseError("没有解析到有效行。请确认表头含 term 和 definition 两列。");
        }
        setRows(parsed);
      },
      error: () => setParseError("文件解析失败,请确认是 UTF-8 编码的 CSV。"),
    });
  }

  async function handleImport() {
    if (rows.length === 0) return;
    setImporting(true);
    setResult(null);
    try {
      const res = await fetch("/api/words/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows }),
      });
      const data = await res.json();
      if (!res.ok) {
        setParseError(data.error ?? "导入失败");
        return;
      }
      setResult(data as ImportResult);
      setRows([]);
      setFileName("");
      router.refresh();
    } catch {
      setParseError("网络异常,请重试");
    } finally {
      setImporting(false);
    }
  }

  return (
    <div>
      <h2 className="font-display text-lg font-semibold tracking-tight">批量导入 CSV</h2>
      <p className="mt-1 text-[13px] text-ink-soft">
        表头需包含 <code className="font-mono text-ink">term</code> 和{" "}
        <code className="font-mono text-ink">definition</code>,可选{" "}
        <code className="font-mono text-ink">example</code>、
        <code className="font-mono text-ink">context</code>、
        <code className="font-mono text-ink">tags</code>(逗号分隔)。导入的词不调用翻译,直接用你给的释义。
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label className="btn-ghost cursor-pointer">
          选择 CSV 文件
          <input
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
              e.target.value = "";
            }}
          />
        </label>
        {fileName && <span className="text-[13px] text-ink-faint">{fileName}</span>}
      </div>

      {parseError && (
        <p className="mt-3 rounded-card border border-clay/30 bg-clay/5 px-3.5 py-2.5 text-[13px] text-clay">
          {parseError}
        </p>
      )}

      {rows.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-[13px] text-ink-soft">
            已解析 <strong className="text-ink">{rows.length}</strong> 个词,预览前 5 行:
          </p>
          <div className="overflow-hidden rounded-card border border-line">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-sage-50 text-ink-soft">
                <tr>
                  <th className="px-3 py-2 font-medium">单词</th>
                  <th className="px-3 py-2 font-medium">释义</th>
                  <th className="px-3 py-2 font-medium">标签</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 5).map((r, i) => (
                  <tr key={i} className="border-t border-line">
                    <td className="px-3 py-2 font-mono">{r.term}</td>
                    <td className="px-3 py-2 text-ink-soft">{r.definition}</td>
                    <td className="px-3 py-2 text-ink-faint">{r.tags || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button className="btn-primary mt-4" onClick={handleImport} disabled={importing}>
            {importing ? "导入中…" : `导入 ${rows.length} 个词`}
          </button>
        </div>
      )}

      {result && (
        <div className="mt-4 rounded-card border border-ok/30 bg-ok/5 px-3.5 py-3 text-[13px] text-ink-soft">
          导入完成:新增 <strong className="text-ok">{result.created}</strong>,跳过重复{" "}
          <strong>{result.skipped}</strong>,失败 <strong>{result.failed}</strong>。
          {result.errors.length > 0 && (
            <ul className="mt-1.5 list-inside list-disc text-clay">
              {result.errors.map((e, i) => (
                <li key={i}>{e}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
