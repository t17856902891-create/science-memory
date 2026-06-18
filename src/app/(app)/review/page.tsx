// src/app/(app)/review/page.tsx
import ReviewSession from "@/components/review/ReviewSession";

export const dynamic = "force-dynamic";

export default function ReviewPage({
  searchParams,
}: {
  searchParams: { tag?: string };
}) {
  return (
    <div className="space-y-6">
      <ReviewSession tag={searchParams.tag ?? null} />
    </div>
  );
}
