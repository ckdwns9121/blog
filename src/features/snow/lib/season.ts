/**
 * 눈을 내리게 할 계절(12월 ~ 2월)인지 판단한다.
 *
 * 페이지는 정적으로 빌드되므로 서버에서 날짜를 보면 빌드 시점이 굳어 버린다.
 * 그래서 이 함수는 브라우저에서, 방문자의 현지 날짜로만 호출한다.
 */
export function isSnowSeason(date: Date): boolean {
  const month = date.getMonth(); // 0 = 1월, 11 = 12월
  return month === 11 || month === 0 || month === 1;
}

/** 방문자가 눈을 껐는지/켰는지 기억하는 localStorage 키 */
export const SNOW_PREFERENCE_KEY = "snow:enabled";
