import styles from "./christmas.module.css";

interface RudolphProps {
  onFinish: () => void;
}

/**
 * 화면 왼쪽 밖에서 세로 중앙을 가로질러 오른쪽 밖으로 날아가는 루돌프.
 * 바깥 div는 가로 이동, 안쪽 div는 위아래 출렁임을 맡아 두 움직임이 겹치지 않게 나눈다.
 * 비행이 끝나면 onFinish로 스스로 사라진다.
 */
export function Rudolph({ onFinish }: RudolphProps) {
  return (
    <div
      className={styles.flight}
      aria-hidden="true"
      onAnimationEnd={(event) => {
        // 안쪽 요소(다리, 코)의 애니메이션 종료 이벤트도 버블링되므로 비행 자체만 본다.
        if (event.target === event.currentTarget) onFinish();
      }}
    >
      <div className={styles.bob}>
        <span className={styles.streak} />
        <svg viewBox="0 0 200 120" className={styles.rudolph} focusable="false">
          <defs>
            <radialGradient id="rudolph-nose-glow">
              <stop offset="0%" stopColor="#ff6b5e" stopOpacity="0.9" />
              <stop offset="45%" stopColor="#ff3b30" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#ff3b30" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* 뒤에 흩날리는 반짝이 */}
          <g className={styles.sparkles}>
            <path d="M22 50 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 Z" fill="#f6c945" />
            <path d="M6 72 l1.5 3.5 l3.5 1.5 l-3.5 1.5 l-1.5 3.5 l-1.5 -3.5 l-3.5 -1.5 l3.5 -1.5 Z" fill="#ffe08a" />
            <path d="M34 82 l1.2 3 l3 1.2 l-3 1.2 l-1.2 3 l-1.2 -3 l-3 -1.2 l3 -1.2 Z" fill="#f6c945" />
          </g>

          {/* 뒷다리 */}
          <g className={styles.legBack}>
            <path d="M70 72 L44 86" stroke="#7d5232" strokeWidth="7" strokeLinecap="round" />
            <path d="M80 76 L56 94" stroke="#8b5d3b" strokeWidth="7" strokeLinecap="round" />
            <circle cx="43" cy="86.5" r="4" fill="#3b2a1e" />
            <circle cx="55" cy="94.5" r="4" fill="#3b2a1e" />
          </g>

          {/* 꼬리 */}
          <ellipse cx="54" cy="56" rx="8" ry="5" fill="#d9b08a" transform="rotate(-20 54 56)" />

          {/* 몸통 */}
          <ellipse cx="94" cy="62" rx="42" ry="20" fill="#9b6a43" />
          <ellipse cx="96" cy="71" rx="30" ry="9" fill="#c99a6e" />

          {/* 앞다리 */}
          <g className={styles.legFront}>
            <path d="M118 72 L146 84" stroke="#7d5232" strokeWidth="7" strokeLinecap="round" />
            <path d="M126 68 L156 74" stroke="#8b5d3b" strokeWidth="7" strokeLinecap="round" />
            <circle cx="147" cy="84.5" r="4" fill="#3b2a1e" />
            <circle cx="157" cy="74" r="4" fill="#3b2a1e" />
          </g>

          {/* 목 */}
          <ellipse cx="132" cy="50" rx="15" ry="11" fill="#9b6a43" transform="rotate(-38 132 50)" />

          {/* 목도리: 끝자락이 뒤로 펄럭인다 */}
          <path d="M120 52 Q132 60 144 50 L146 56 Q132 67 119 58 Z" fill="#d94141" />
          <path className={styles.scarfTail} d="M124 56 Q110 60 98 54 L100 62 Q112 66 125 61 Z" fill="#c23333" />
          <circle cx="134" cy="60" r="3.4" fill="#f6c945" stroke="#c99a1e" strokeWidth="0.8" />

          {/* 뿔 */}
          <g stroke="#6b4423" strokeWidth="3.4" strokeLinecap="round" fill="none">
            <path d="M140 27 C138 16 132 9 124 5" />
            <path d="M134 15 C129 13 125 15 121 19" />
            <path d="M148 25 C150 14 156 8 164 6" />
            <path d="M152 15 C156 13 160 14 164 18" />
          </g>

          {/* 귀 */}
          <ellipse cx="133" cy="32" rx="8" ry="4" fill="#8b5d3b" transform="rotate(-25 133 32)" />

          {/* 머리 */}
          <ellipse cx="148" cy="40" rx="18" ry="14" fill="#a87249" />
          <ellipse cx="164" cy="46" rx="13" ry="9" fill="#c99a6e" />

          {/* 눈 */}
          <circle cx="152" cy="35" r="2.8" fill="#2a1d14" />
          <circle cx="153" cy="34" r="0.9" fill="#fff" />
          {/* 볼 */}
          <ellipse cx="156" cy="46" rx="3.6" ry="2.2" fill="#f08c7a" opacity="0.6" />

          {/* 빨간 코 */}
          <circle cx="177" cy="45" r="15" fill="url(#rudolph-nose-glow)" className={styles.noseGlow} />
          <circle cx="177" cy="45" r="6" fill="#ff3b30" />
          <circle cx="175" cy="43" r="1.8" fill="#ffd2cc" />
        </svg>
      </div>
    </div>
  );
}
