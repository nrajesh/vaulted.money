import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { useSteadyHeight } from "./useSteadyHeight";

const List = ({ full }: { full: boolean }) => {
  const ref = useSteadyHeight<HTMLDivElement>(full);
  return <div ref={ref} data-testid="list" />;
};

describe("useSteadyHeight", () => {
  it("holds the full page's height on a shorter one", () => {
    const height = { value: 500 };
    Object.defineProperty(HTMLDivElement.prototype, "offsetHeight", {
      configurable: true,
      get: () => height.value,
    });
    const { getByTestId, rerender } = render(<List full />);
    height.value = 100;
    rerender(<List full={false} />);
    expect(getByTestId("list").style.minHeight).toBe("500px");
    rerender(<List full />);
    expect(getByTestId("list").style.minHeight).toBe("");
    delete (HTMLDivElement.prototype as { offsetHeight?: number }).offsetHeight;
  });
});
