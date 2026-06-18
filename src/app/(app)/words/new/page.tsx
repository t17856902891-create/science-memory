// src/app/(app)/words/new/page.tsx
import WordForm from "@/components/WordForm";
import CsvImport from "@/components/CsvImport";

export default function NewWordPage() {
  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">加一个词</h1>
        <p className="mt-1 text-[14px] text-ink-soft">
          输入英文,自动补全音标、发音和释义。补上你遇到它时的真实语境,记得最牢。
        </p>
      </div>

      <WordForm />

      <div className="border-t border-line pt-8">
        <CsvImport />
      </div>
    </div>
  );
}
