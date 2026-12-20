import { act, fireEvent, render, screen } from "@testing-library/react";
import { ChristmasDecoration } from "../ui/ChristmasDecoration";
import { isChristmasSeason, RUDOLPH_SEEN_KEY } from "../lib/season";

function mockReducedMotion(reduce: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: (query: string) => ({
      matches: reduce,
      media: query,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    }),
  });
}

describe("isChristmasSeason", () => {
  it.each([
    ["2026-12-01", true],
    ["2026-12-25", true],
    ["2026-12-31", true],
    ["2027-01-06", true],
    ["2027-01-07", false],
    ["2026-11-30", false],
    ["2026-07-15", false],
  ])("%s → %s", (iso, expected) => {
    const [y, m, d] = iso.split("-").map(Number);
    expect(isChristmasSeason(new Date(y, m - 1, d))).toBe(expected);
  });
});

describe("ChristmasDecoration", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    window.sessionStorage.clear();
    mockReducedMotion(false);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("시즌이 아니면 아무것도 그리지 않는다", () => {
    jest.setSystemTime(new Date(2026, 6, 15));
    const { container } = render(<ChristmasDecoration />);
    expect(container).toBeEmptyDOMElement();
  });

  it("시즌에는 트리를 두고, 탭에서 처음 한 번 루돌프를 날린다", () => {
    jest.setSystemTime(new Date(2026, 11, 20));
    const { container } = render(<ChristmasDecoration />);

    const tree = screen.getByRole("button", { name: "루돌프 부르기" });
    expect(tree).toBeInTheDocument();
    expect(container.querySelector("[class*='flight']")).toBeNull();

    act(() => {
      jest.advanceTimersByTime(1200);
    });
    expect(container.querySelector("[class*='flight']")).not.toBeNull();
    expect(window.sessionStorage.getItem(RUDOLPH_SEEN_KEY)).toBe("1");
  });

  it("이미 본 탭에서는 자동으로 날리지 않지만 트리를 누르면 다시 날아온다", () => {
    jest.setSystemTime(new Date(2026, 11, 24));
    window.sessionStorage.setItem(RUDOLPH_SEEN_KEY, "1");
    const { container } = render(<ChristmasDecoration />);

    act(() => {
      jest.advanceTimersByTime(5000);
    });
    expect(container.querySelector("[class*='flight']")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "루돌프 부르기" }));
    expect(container.querySelector("[class*='flight']")).not.toBeNull();
  });

  it("동작 줄이기 설정에서는 트리만 보이고 루돌프는 날지 않는다", () => {
    jest.setSystemTime(new Date(2026, 11, 25));
    mockReducedMotion(true);
    const { container } = render(<ChristmasDecoration />);

    act(() => {
      jest.advanceTimersByTime(5000);
    });
    expect(screen.queryByRole("button")).toBeNull();
    expect(container.querySelector("svg")).not.toBeNull();
    expect(container.querySelector("[class*='flight']")).toBeNull();
  });
});
