// src/components/review/AudioButton.tsx
"use client";

import { useRef } from "react";

export default function AudioButton({
  url,
  autoPlay = false,
  label = "发音",
}: {
  url: string | null;
  autoPlay?: boolean;
  label?: string;
}) {
  const ref = useRef<HTMLAudioElement | null>(null);
  if (!url) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.play().catch(() => {})}
        className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-[13px] text-ink-soft transition hover:bg-sage-50"
        title="播放发音 (P)"
      >
        <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden>
          <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4.03v8.06A4.5 4.5 0 0 0 16.5 12z" />
        </svg>
        {label}
      </button>
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <audio ref={ref} src={url} preload="auto" autoPlay={autoPlay} />
    </>
  );
}
