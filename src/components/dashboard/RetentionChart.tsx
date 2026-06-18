// src/components/dashboard/RetentionChart.tsx
"use client";

// 无依赖 SVG 图:柱=每日复习张数,线=当日答对率(%),虚线=目标保持率。
export default function RetentionChart({
  data,
  target,
}: {
  data: { date: string; reviews: number; retention: number }[];
  target: number;
}) {
  const W = 640;
  const H = 200;
  const pad = { top: 16, right: 16, bottom: 28, left: 32 };
  const innerW = W - pad.left - pad.right;
  const innerH = H - pad.top - pad.bottom;

  const maxReviews = Math.max(1, ...data.map((d) => d.reviews));
  const n = data.length;
  const slot = innerW / n;
  const barW = Math.max(2, Math.min(18, slot * 0.6));

  const x = (i: number) => pad.left + slot * i + slot / 2;
  const yReviews = (v: number) => pad.top + innerH - (v / maxReviews) * innerH;
  const yPct = (v: number) => pad.top + innerH - (v / 100) * innerH;

  // 折线路径(只连有复习的点)
  const linePts = data.map((d, i) => `${x(i)},${yPct(d.retention)}`).join(" ");

  return (
    <div className="overflow-x-auto">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full min-w-[480px]"
        role="img"
        aria-label="近 30 天复习量与答对率"
      >
        {/* 纵轴网格(0/50/100%) */}
        {[0, 50, 100].map((p) => (
          <g key={p}>
            <line
              x1={pad.left}
              x2={W - pad.right}
              y1={yPct(p)}
              y2={yPct(p)}
              stroke="#E7E2D7"
              strokeWidth={1}
            />
            <text x={4} y={yPct(p) + 3} fontSize={9} fill="#6B756F">
              {p}
            </text>
          </g>
        ))}

        {/* 目标保持率虚线 */}
        <line
          x1={pad.left}
          x2={W - pad.right}
          y1={yPct(target)}
          y2={yPct(target)}
          stroke="#C7522A"
          strokeWidth={1}
          strokeDasharray="4 3"
          opacity={0.7}
        />

        {/* 复习量柱 */}
        {data.map((d, i) => (
          <rect
            key={d.date}
            x={x(i) - barW / 2}
            y={yReviews(d.reviews)}
            width={barW}
            height={pad.top + innerH - yReviews(d.reviews)}
            rx={2}
            fill="#C8D2BD"
          >
            <title>
              {d.date}:{d.reviews} 张 · 答对 {d.retention}%
            </title>
          </rect>
        ))}

        {/* 答对率折线 + 点 */}
        {n > 1 && (
          <polyline points={linePts} fill="none" stroke="#1F2A24" strokeWidth={1.5} />
        )}
        {data.map((d, i) => (
          <circle key={d.date} cx={x(i)} cy={yPct(d.retention)} r={2.5} fill="#1F2A24">
            <title>
              {d.date}:答对 {d.retention}%
            </title>
          </circle>
        ))}

        {/* x 轴首尾日期 */}
        {n > 0 && (
          <>
            <text x={x(0)} y={H - 8} fontSize={9} fill="#6B756F" textAnchor="middle">
              {data[0].date.slice(5)}
            </text>
            <text
              x={x(n - 1)}
              y={H - 8}
              fontSize={9}
              fill="#6B756F"
              textAnchor="middle"
            >
              {data[n - 1].date.slice(5)}
            </text>
          </>
        )}
      </svg>
    </div>
  );
}
