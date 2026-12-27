import { SnowPile } from "../snowPile";
import { isSnowSeason } from "../season";

const LIFE = 10_000;
const MELT = 4_000;

function makePile(maxHeight = 40) {
  return new SnowPile({ columns: 50, maxHeight, lifeMs: LIFE, meltMs: MELT, bucketMs: 1000, spread: 2 });
}

describe("isSnowSeason", () => {
  it.each([
    ["2026-12-01", true],
    ["2026-12-25", true],
    ["2027-01-15", true],
    ["2027-02-28", true],
    ["2027-03-01", false],
    ["2026-11-30", false],
    ["2026-07-15", false],
  ])("%s → %s", (iso, expected) => {
    const [y, m, d] = iso.split("-").map(Number);
    expect(isSnowSeason(new Date(y, m - 1, d))).toBe(expected);
  });
});

describe("SnowPile", () => {
  it("눈송이가 닿은 기둥에 가장 많이, 이웃에는 조금씩 쌓인다", () => {
    const pile = makePile();
    pile.deposit(25, 10, 0);
    pile.update(0);

    expect(pile.heights[25]).toBeGreaterThan(pile.heights[24]);
    expect(pile.heights[24]).toBeGreaterThan(pile.heights[23]);
    expect(pile.heights[24]).toBeCloseTo(pile.heights[26]);
    expect(pile.heights[20]).toBe(0);
    expect(pile.total()).toBeCloseTo(10, 4);
  });

  it("화면에 그리는 표면은 봉우리를 펴서 낮고 넓게 만들되 눈의 양은 거의 같다", () => {
    const pile = new SnowPile({ columns: 50, maxHeight: 40, lifeMs: LIFE, meltMs: MELT, spread: 1, smooth: 4 });
    pile.deposit(25, 12, 0);
    pile.update(0);

    const sum = (a: Float32Array) => a.reduce((x, y) => x + y, 0);
    expect(Math.max(...pile.surface)).toBeLessThan(Math.max(...pile.heights));
    expect(pile.surface[20]).toBeGreaterThan(0);
    expect(sum(pile.surface)).toBeCloseTo(sum(pile.heights), 3);
  });

  it("계속 쌓여도 최대 높이를 넘지 않는다", () => {
    const pile = makePile(20);
    for (let i = 0; i < 2000; i++) pile.deposit(25, 10, 0);
    pile.update(0);

    expect(Math.max(...pile.heights)).toBeLessThanOrEqual(20);
    expect(pile.heights[25]).toBeGreaterThan(19);
  });

  it("쌓인 지 lifeMs 동안은 그대로 있다가, meltMs 동안 녹아 사라진다", () => {
    const pile = makePile();
    pile.deposit(25, 10, 0); // 0~1초 묶음, 나이 기준은 0.5초
    pile.update(0);
    const full = pile.total();

    pile.update(LIFE + 500 - 1);
    expect(pile.total()).toBeCloseTo(full, 4);

    pile.update(LIFE + 500 + MELT / 2);
    expect(pile.total()).toBeCloseTo(full / 2, 4);

    pile.update(LIFE + 500 + MELT);
    expect(pile.total()).toBe(0);
  });

  it("오래된 눈이 먼저 녹고 새 눈은 남는다", () => {
    const pile = makePile();
    pile.deposit(10, 10, 0);
    pile.deposit(40, 10, 8_000);

    pile.update(LIFE + MELT + 1000);
    expect(pile.heights[10]).toBe(0);
    expect(pile.heights[40]).toBeGreaterThan(0);
  });

  it("쓸어내면 그 주변 눈이 줄고, 줄어든 양을 돌려준다", () => {
    const pile = makePile();
    for (let c = 0; c < 50; c += 2) pile.deposit(c, 10, 0);
    pile.update(0);
    const before = pile.total();
    const far = pile.heights[45];

    const removed = pile.sweep(10, 4, 0.5);
    pile.update(0);

    expect(removed).toBeGreaterThan(0);
    expect(pile.total()).toBeCloseTo(before - removed, 3);
    expect(pile.heights[45]).toBeCloseTo(far);
  });
});
