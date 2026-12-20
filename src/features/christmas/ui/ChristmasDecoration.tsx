"use client";

import { useCallback, useEffect, useState } from "react";
import { isChristmasSeason, RUDOLPH_SEEN_KEY } from "../lib/season";
import { ChristmasTree } from "./ChristmasTree";
import { Rudolph } from "./Rudolph";
import styles from "./christmas.module.css";

/** 페이지가 뜬 뒤 루돌프가 출발하기까지 기다리는 시간 */
const FIRST_FLIGHT_DELAY_MS = 1200;

function readSeen(): boolean {
  try {
    return window.sessionStorage.getItem(RUDOLPH_SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

function markSeen() {
  try {
    window.sessionStorage.setItem(RUDOLPH_SEEN_KEY, "1");
  } catch {
    // 시크릿 모드 등에서 저장이 막혀도 장식은 그대로 동작한다.
  }
}

/**
 * 크리스마스 시즌(12/1 ~ 1/6)에만 보이는 장식.
 * - 오른쪽 아래 구석에 트리를 둔다.
 * - 탭에서 처음 한 번 루돌프가 화면 세로 중앙을 가로질러 날아간다.
 * - 트리를 누르면 루돌프를 다시 부를 수 있다.
 *
 * 날짜는 방문자 브라우저에서 확인한다. 정적 빌드라 서버 날짜를 쓰면 빌드 시점에 굳는다.
 * 동작 줄이기 설정을 켠 방문자에게는 트리만 보여 주고 루돌프는 날리지 않는다.
 */
export function ChristmasDecoration() {
  const [inSeason, setInSeason] = useState(false);
  const [motionOk, setMotionOk] = useState(false);
  // 0이면 비행 중이 아니다. 값이 바뀔 때마다 Rudolph를 새로 마운트해 애니메이션을 처음부터 재생한다.
  const [flight, setFlight] = useState(0);

  useEffect(() => {
    if (!isChristmasSeason(new Date())) return;
    setInSeason(true);

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    setMotionOk(!reduceMotion.matches);
    const onChange = (event: MediaQueryListEvent) => {
      setMotionOk(!event.matches);
      if (event.matches) setFlight(0);
    };
    reduceMotion.addEventListener("change", onChange);

    let timer: number | undefined;
    if (!reduceMotion.matches && !readSeen()) {
      timer = window.setTimeout(() => {
        markSeen();
        setFlight((n) => n + 1);
      }, FIRST_FLIGHT_DELAY_MS);
    }

    return () => {
      reduceMotion.removeEventListener("change", onChange);
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, []);

  const summonRudolph = useCallback(() => setFlight((n) => n + 1), []);
  const finishFlight = useCallback(() => setFlight(0), []);

  if (!inSeason) return null;

  return (
    <>
      {motionOk ? (
        <button
          type="button"
          className={styles.treeButton}
          onClick={summonRudolph}
          aria-label="루돌프 부르기"
          title="루돌프 부르기"
        >
          <ChristmasTree />
        </button>
      ) : (
        <div className={styles.treeStatic} aria-hidden="true">
          <ChristmasTree />
        </div>
      )}
      {motionOk && flight > 0 && <Rudolph key={flight} onFinish={finishFlight} />}
    </>
  );
}
