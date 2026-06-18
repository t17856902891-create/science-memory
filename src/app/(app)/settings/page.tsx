// src/app/(app)/settings/page.tsx
import SettingsForm from "@/components/SettingsForm";

export const dynamic = "force-dynamic";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">设置</h1>
        <p className="mt-1 text-[14px] text-ink-soft">
          调整调度强度和每日学习量。改动立即影响下一次复习的安排。
        </p>
      </div>
      <SettingsForm />
    </div>
  );
}
