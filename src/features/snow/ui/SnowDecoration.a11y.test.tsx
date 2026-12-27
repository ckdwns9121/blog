import { fireEvent, render, screen } from "@testing-library/react";
import { SnowDecoration } from "./SnowDecoration";
import { SNOW_PREFERENCE_KEY } from "../lib/season";
import { expectNoA11yViolations } from "@/test/a11y";

function mockReducedMotion(reduce: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: (query: string) => ({ matches: reduce, media: query }),
  });
}

describe("SnowDecoration", () => {
  beforeAll(() => {
    // jsdom에는 캔버스가 없다. 컨텍스트가 없으면 장면을 시작하지 않는 경로를 탄다.
    jest.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  });

  beforeEach(() => {
    jest.useFakeTimers();
    window.localStorage.clear();
    mockReducedMotion(false);
  });

  afterEach(() => {
    jest.useRealTimers();
    delete document.documentElement.dataset.snow;
  });

  it("겨울이 아니면 아무것도 그리지 않는다", () => {
    jest.setSystemTime(new Date(2026, 6, 15));
    const { container } = render(<SnowDecoration />);
    expect(container).toBeEmptyDOMElement();
  });

  it("겨울에는 눈이 켜진 채로 시작하고, 버튼으로 끄면 선택을 기억한다", async () => {
    jest.setSystemTime(new Date(2026, 11, 24));
    const { container } = render(<SnowDecoration />);

    const button = screen.getByRole("button", { name: "눈 내리기" });
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(container.querySelector("canvas")).toHaveAttribute("aria-hidden", "true");
    expect(document.documentElement.dataset.snow).toBe("on");

    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(container.querySelector("canvas")).toBeNull();
    expect(document.documentElement.dataset.snow).toBeUndefined();
    expect(window.localStorage.getItem(SNOW_PREFERENCE_KEY)).toBe("off");

    jest.useRealTimers();
    await expectNoA11yViolations(container);
  });

  it("꺼 둔 선택은 다음 방문에도 유지된다", () => {
    jest.setSystemTime(new Date(2027, 0, 10));
    window.localStorage.setItem(SNOW_PREFERENCE_KEY, "off");
    const { container } = render(<SnowDecoration />);

    expect(screen.getByRole("button", { name: "눈 내리기" })).toHaveAttribute("aria-pressed", "false");
    expect(container.querySelector("canvas")).toBeNull();
  });

  it("동작 줄이기 설정이면 꺼진 채로 시작하지만 켤 수 있다", () => {
    jest.setSystemTime(new Date(2026, 11, 25));
    mockReducedMotion(true);
    const { container } = render(<SnowDecoration />);

    const button = screen.getByRole("button", { name: "눈 내리기" });
    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(container.querySelector("canvas")).toBeNull();

    fireEvent.click(button);
    expect(container.querySelector("canvas")).not.toBeNull();
  });
});
