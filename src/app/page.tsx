// src/app/page.tsx
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import SignInButton from "@/components/SignInButton";

export default async function LandingPage() {
  const session = await getServerSession(authOptions);
  if (session?.user) redirect("/words");

  return (
    <main className="relative min-h-dvh overflow-hidden">
      {/* 背景:极细网格,呼应"笔记本纸张" */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #E7E2D7 1px, transparent 1px), linear-gradient(to bottom, #E7E2D7 1px, transparent 1px)",
          backgroundSize: "28px 28px",
          maskImage:
            "radial-gradient(ellipse 80% 60% at 50% 0%, black 40%, transparent 100%)",
        }}
      />

      <div className="relative mx-auto flex min-h-dvh max-w-3xl flex-col px-6">
        <header className="flex items-center justify-between py-6">
          <span className="font-display text-lg font-semibold tracking-tight">
            科学记忆
          </span>
          <span className="text-[13px] text-ink-faint">FSRS · 间隔重复</span>
        </header>

        <section className="flex flex-1 flex-col justify-center py-16">
          {/* Hero:把产品最核心的"一个词 → 一张会安排复习的卡"直接演示出来 */}
          <p className="mb-5 text-[13px] font-medium uppercase tracking-[0.18em] text-sage-500">
            你的私人生词本
          </p>
          <h1 className="font-display text-[2.6rem] font-semibold leading-[1.08] tracking-tight sm:text-[3.4rem]">
            记下真正
            <br />
            难住你的那些词。
          </h1>
          <p className="mt-6 max-w-xl text-[16px] leading-relaxed text-ink-soft">
            不背别人的词书。把你在邮件、文档、游戏里遇到的生词输进来,
            系统自动补全音标、发音和释义,再用 FSRS 算法安排每一次复习——
            在你快要忘记的那一刻,刚好让你再见到它。
          </p>

          {/* 演示卡片:静态展示一张词卡的样子 */}
          <div className="mt-10 max-w-sm rounded-card border border-line bg-white p-5 shadow-card">
            <div className="flex items-baseline justify-between">
              <span className="font-display text-2xl font-semibold"> subtle</span>
              <span className="font-mono text-[13px] text-ink-faint">/ˈsʌt.əl/</span>
            </div>
            <p className="mt-1.5 text-[14px] text-ink-soft">adj. 微妙的;不易察觉的</p>
            <div className="mt-4 flex gap-1.5">
              <span className="flex-1 rounded-md bg-clay/10 py-1.5 text-center text-[12px] text-clay">
                忘记
              </span>
              <span className="flex-1 rounded-md bg-amber/10 py-1.5 text-center text-[12px] text-amber">
                困难
              </span>
              <span className="flex-1 rounded-md bg-ok/10 py-1.5 text-center text-[12px] text-ok">
                良好
              </span>
              <span className="flex-1 rounded-md bg-sky/10 py-1.5 text-center text-[12px] text-sky">
                简单
              </span>
            </div>
          </div>

          <div className="mt-10">
            <SignInButton />
            <p className="mt-3 text-[13px] text-ink-faint">
              用 GitHub 登录,数据存在你自己的云端数据库里。
            </p>
          </div>
        </section>

        <footer className="py-6 text-[12px] text-ink-faint">
          极简输入 · 科学复习
        </footer>
      </div>
    </main>
  );
}
