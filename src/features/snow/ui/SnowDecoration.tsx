"use client";

import { useEffect, useRef, useState } from "react";
import { isSnowSeason, SNOW_PREFERENCE_KEY } from "../lib/season";
import { SnowScene } from "../lib/snowScene";
import styles from "./snow.module.css";

function readPreference(): boolean | null {
  try {
    const value = window.localStorage.getItem(SNOW_PREFERENCE_KEY);
    if (value === "on") return true;
    if (value === "off") return false;
  } catch {
    // 저장소가 막혀 있으면 기본값을 쓴다.
  }
  return null;
}

function writePreference(on: boolean) {
  try {
    window.localStorage.setItem(SNOW_PREFERENCE_KEY, on ? "on" : "off");
  } catch {
    // 시크릿 모드 등에서 저장이 막혀도 이번 방문에는 그대로 동작한다.
  }
}

/** 화면 전체에 눈을 그리는 캔버스. 마운트되면 시작하고 언마운트되면 멈춘다. */
function SnowCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const scene = new SnowScene(canvas, ctx);
    const root = document.documentElement;
    const syncTheme = () => scene.setDark(root.classList.contains("dark"));
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });

    scene.start();
    return () => {
      scene.stop();
      observer.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />;
}

/**
 * 겨울(12~2월)에만 블로그 위로 눈이 내린다.
 * - 눈은 바닥에 쌓이고, 쌓인 지 시간이 지나면 녹는다.
 * - 포인터 근처의 눈송이는 비켜 가고, 포인터로 바닥 눈을 훑으면 흩날린다.
 * - 오른쪽 아래 버튼으로 끄고 켤 수 있고, 선택은 기억한다.
 *   (WCAG 2.2.2: 저절로 5초 넘게 움직이는 콘텐츠는 멈출 방법이 있어야 한다.)
 * - 동작 줄이기 설정을 켠 방문자에게는 기본으로 꺼 두고, 원하면 켤 수 있다.
 */
export function SnowDecoration() {
  const [inSeason, setInSeason] = useState(false);
  const [on, setOn] = useState(false);

  useEffect(() => {
    if (!isSnowSeason(new Date())) return;
    setInSeason(true);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setOn(readPreference() ?? !reduceMotion);
  }, []);

  // 눈이 쌓이는 동안 푸터 글씨가 눈에 묻히지 않게 아래 여백을 늘린다(globals.css).
  useEffect(() => {
    const root = document.documentElement;
    if (on) root.dataset.snow = "on";
    else delete root.dataset.snow;
    return () => {
      delete root.dataset.snow;
    };
  }, [on]);

  if (!inSeason) return null;

  const toggle = () => {
    writePreference(!on);
    setOn(!on);
  };

  return (
    <>
      {on && <SnowCanvas />}
      <button type="button" className={styles.toggle} onClick={toggle} aria-pressed={on} aria-label="눈 내리기">
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={styles.icon}>
          <g stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none">
            <path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5" />
            <path d="M9.6 4.2 12 6.2l2.4-2M9.6 19.8l2.4-2 2.4 2M4.4 10.3l2.9.9-.6 3M17.3 9.9l2.9-.9-.6-3M6.7 9.9 3.8 9l.6-3M19.6 13.7l-2.9 1 .6 3" />
          </g>
          {!on && <path d="M4 4l16 16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}
        </svg>
      </button>
    </>
  );
}
