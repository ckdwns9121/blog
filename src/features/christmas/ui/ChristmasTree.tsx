import styles from "./christmas.module.css";

/** 트리에 달린 전구. 좌표는 viewBox(0 0 120 150) 기준이다. */
const LIGHTS = [
  { cx: 52, cy: 40, color: "#f2c14e", delay: "0s" },
  { cx: 68, cy: 52, color: "#e5534b", delay: "0.4s" },
  { cx: 45, cy: 66, color: "#7cc4f5", delay: "0.8s" },
  { cx: 74, cy: 76, color: "#f2c14e", delay: "1.2s" },
  { cx: 58, cy: 84, color: "#e5534b", delay: "0.2s" },
  { cx: 36, cy: 98, color: "#f2c14e", delay: "0.6s" },
  { cx: 84, cy: 102, color: "#7cc4f5", delay: "1s" },
  { cx: 62, cy: 108, color: "#f2c14e", delay: "1.4s" },
  { cx: 46, cy: 116, color: "#e5534b", delay: "0.3s" },
] as const;

/**
 * 오른쪽 아래 구석에 놓이는 작은 트리.
 * 잎은 블로그 primary green 계열로 칠해 사이트 색과 어울리게 한다.
 */
export function ChristmasTree() {
  return (
    <svg viewBox="0 0 120 150" className={styles.tree} aria-hidden="true" focusable="false">
      {/* 바닥 눈 */}
      <ellipse cx="60" cy="142" rx="50" ry="6" className={styles.snow} />

      {/* 줄기 */}
      <rect x="53" y="122" width="14" height="18" rx="2" fill="#7a5235" />

      {/* 잎 세 층: 아래가 가장 크고 어둡다 */}
      <path d="M60 52 L104 126 Q60 134 16 126 Z" fill="var(--color-primary-700)" />
      <path d="M60 34 L94 96 Q60 103 26 96 Z" fill="var(--color-primary-600)" />
      <path d="M60 18 L84 66 Q60 72 36 66 Z" fill="var(--color-primary-500)" />

      {/* 가랜드 */}
      <path d="M38 64 Q60 76 82 62" className={styles.garland} />
      <path d="M30 94 Q60 108 92 92" className={styles.garland} />

      {/* 전구 */}
      {LIGHTS.map((light) => (
        <circle
          key={`${light.cx}-${light.cy}`}
          cx={light.cx}
          cy={light.cy}
          r="3.6"
          fill={light.color}
          className={styles.light}
          style={{ animationDelay: light.delay, color: light.color }}
        />
      ))}

      {/* 꼭대기 별 */}
      <g className={styles.star}>
        <path
          d="M60 2 L64.4 11.6 L74.8 12.6 L67 19.6 L69.2 29.8 L60 24.6 L50.8 29.8 L53 19.6 L45.2 12.6 L55.6 11.6 Z"
          fill="#f6c945"
          stroke="#e0a81e"
          strokeWidth="1"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
