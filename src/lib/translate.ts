// src/lib/translate.ts
// 中文释义兜底:Free Dictionary 不返回中文,这里调翻译 API 补上。
// 支持百度 / 有道,由 TRANSLATE_PROVIDER 控制。任一失败都安静降级为空串,交给用户手填。

import crypto from "crypto";

type Provider = "baidu" | "youdao" | "none";

function md5(s: string) {
  return crypto.createHash("md5").update(s, "utf8").digest("hex");
}

function getProvider(): Provider {
  const p = (process.env.TRANSLATE_PROVIDER || "none").toLowerCase();
  if (p === "baidu" || p === "youdao") return p;
  return "none";
}

// ── 百度翻译 通用文本翻译 API ──
async function translateBaidu(text: string): Promise<string | null> {
  const appid = process.env.BAIDU_TRANSLATE_APPID;
  const key = process.env.BAIDU_TRANSLATE_KEY;
  if (!appid || !key) return null;

  const salt = Date.now().toString();
  const sign = md5(appid + text + salt + key);
  const params = new URLSearchParams({
    q: text,
    from: "en",
    to: "zh",
    appid,
    salt,
    sign,
  });

  try {
    const res = await fetch(
      "https://fanyi-api.baidu.com/api/trans/vip/translate",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: params.toString(),
        // 翻译是补充项,设短超时避免拖慢录入
        signal: AbortSignal.timeout(6000),
      },
    );
    const data = await res.json();
    if (data?.trans_result?.length) {
      return data.trans_result.map((r: { dst: string }) => r.dst).join("；");
    }
    return null;
  } catch {
    return null;
  }
}

// ── 有道智云 文本翻译 API ──
function youdaoInput(q: string) {
  const len = q.length;
  if (len <= 20) return q;
  return q.substring(0, 10) + len + q.substring(len - 10);
}

async function translateYoudao(text: string): Promise<string | null> {
  const appKey = process.env.YOUDAO_APP_KEY;
  const appSecret = process.env.YOUDAO_APP_SECRET;
  if (!appKey || !appSecret) return null;

  const salt = crypto.randomUUID();
  const curtime = Math.round(Date.now() / 1000).toString();
  const signStr = appKey + youdaoInput(text) + salt + curtime + appSecret;
  const sign = crypto.createHash("sha256").update(signStr).digest("hex");

  const params = new URLSearchParams({
    q: text,
    from: "en",
    to: "zh-CHS",
    appKey,
    salt,
    sign,
    signType: "v3",
    curtime,
  });

  try {
    const res = await fetch("https://openapi.youdao.com/api", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
      signal: AbortSignal.timeout(6000),
    });
    const data = await res.json();
    if (data?.translation?.length) return data.translation.join("；");
    return null;
  } catch {
    return null;
  }
}

export async function translateToZh(
  text: string,
): Promise<{ text: string | null; provider: Provider; hit: boolean }> {
  const provider = getProvider();
  let out: string | null = null;
  if (provider === "baidu") out = await translateBaidu(text);
  else if (provider === "youdao") out = await translateYoudao(text);
  return { text: out, provider, hit: out !== null };
}

export function currentTranslateProvider(): Provider {
  return getProvider();
}
