/**
 * 크리스마스 장식을 보여줄 기간인지 판단한다.
 *
 * 페이지는 정적으로 빌드되므로 서버에서 날짜를 보면 빌드 시점이 굳어 버린다.
 * 그래서 이 함수는 브라우저에서, 방문자의 현지 날짜로만 호출한다.
 * 기간은 12월 1일부터 1월 6일(주현절)까지다.
 */
export function isChristmasSeason(date: Date): boolean {
  const month = date.getMonth(); // 0 = 1월, 11 = 12월
  const day = date.getDate();

  if (month === 11) return true;
  if (month === 0 && day <= 6) return true;
  return false;
}

/** 같은 탭에서 루돌프가 이미 날아갔는지 기록하는 sessionStorage 키 */
export const RUDOLPH_SEEN_KEY = "christmas:rudolph-seen";
