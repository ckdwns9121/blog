import { act, render, screen } from "@testing-library/react";
import { ChristmasDecoration } from "./ChristmasDecoration";
import { expectNoA11yViolations } from "@/test/a11y";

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

describe("ChristmasDecoration accessibility", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 11, 24));
    window.sessionStorage.clear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("트리 버튼에 이름이 있고, 날아가는 루돌프는 보조기술에서 숨긴다", async () => {
    mockReducedMotion(false);
    const { container } = render(<ChristmasDecoration />);
    act(() => {
      jest.advanceTimersByTime(1200);
    });

    expect(screen.getByRole("button", { name: "루돌프 부르기" })).toBeInTheDocument();
    expect(container.querySelector("[class*='flight']")).toHaveAttribute("aria-hidden", "true");

    jest.useRealTimers();
    await expectNoA11yViolations(container);
  });

  it("동작 줄이기에서는 누를 것 없는 장식만 남는다", async () => {
    mockReducedMotion(true);
    const { container } = render(<ChristmasDecoration />);

    expect(screen.queryByRole("button")).toBeNull();

    jest.useRealTimers();
    await expectNoA11yViolations(container);
  });
});
