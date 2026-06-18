// src/components/AppNav.tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";

const links = [
  { href: "/words", label: "词库" },
  { href: "/words/new", label: "加词" },
  { href: "/review", label: "复习" },
  { href: "/dashboard", label: "仪表盘" },
];
// 桌面端额外显示设置;移动底栏只保留 4 个核心入口
const desktopLinks = [...links, { href: "/settings", label: "设置" }];

export default function AppNav({ userName }: { userName: string }) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-paper/85 backdrop-blur">
      <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-3">
        <div className="flex items-center gap-5">
          <Link href="/words" className="font-display text-base font-semibold tracking-tight">
            科学记忆
          </Link>
          <nav className="hidden items-center gap-1 sm:flex">
            {desktopLinks.map((l) => {
              const active = pathname === l.href;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`rounded-md px-2.5 py-1.5 text-[13px] transition ${
                    active
                      ? "bg-sage-100 text-ink"
                      : "text-ink-faint hover:bg-sage-50 hover:text-ink-soft"
                  }`}
                >
                  {l.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden text-[13px] text-ink-faint sm:inline">{userName}</span>
          <button
            onClick={() => signOut({ callbackUrl: "/" })}
            className="rounded-md px-2 py-1 text-[13px] text-ink-faint hover:text-clay"
          >
            退出
          </button>
        </div>
      </div>

      {/* 移动端底部标签栏:碎片化单手复习 */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-paper/95 backdrop-blur sm:hidden">
        {links.map((l) => {
          const active = pathname === l.href;
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] ${
                active ? "text-ink" : "text-ink-faint"
              }`}
            >
              {l.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
