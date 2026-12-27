import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { useTwoFingerSelect } from "./useTwoFingerSelect";

const picked = vi.fn();
const List = () => {
  useTwoFingerSelect();
  return (
    <ul>
      {["a", "b", "c"].map((id) => (
        <li key={id} data-select-row="" data-testid={id}>
          <button
            type="button"
            role="checkbox"
            aria-checked="false"
            onClick={() => picked(id)}
          />
        </li>
      ))}
    </ul>
  );
};

const touches = (x: number, y: number, gap = 60) => ({
  touches: [
    { clientX: x, clientY: y },
    { clientX: x + gap, clientY: y },
  ],
});

describe("two-finger drag to select", () => {
  it("selects the rows the fingers pass over", () => {
    render(<List />);
    const rows = ["a", "b", "c"].map((id) => screen.getByTestId(id));
    document.elementFromPoint = (_x, y) => rows[Math.floor(y / 100)];
    fireEvent.touchStart(rows[0], touches(10, 50));
    fireEvent.touchMove(rows[0], touches(10, 250));
    expect(picked.mock.calls.flat()).toEqual(["a", "b", "c"]);
  });

  it("leaves a pinch alone", () => {
    picked.mockClear();
    render(<List />);
    const row = screen.getByTestId("a");
    document.elementFromPoint = () => row;
    fireEvent.touchStart(row, touches(10, 50, 60));
    fireEvent.touchMove(row, touches(10, 50, 200));
    expect(picked).not.toHaveBeenCalled();
  });
});
