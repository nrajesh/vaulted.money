import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useCardReorder } from "./useCardReorder";

vi.mock("@/utils/haptics", () => ({ lightHaptic: vi.fn() }));

const List = ({
  ids,
  onReorder,
}: {
  ids: string[];
  onReorder: (id: string, target: string) => void;
}) => {
  const handle = useCardReorder(onReorder, ids.join());
  return (
    <ul>
      {ids.map((id) => (
        <li key={id} data-testid={id} data-reorder-id={id}>
          <button {...handle}>{`drag ${id}`}</button>
        </li>
      ))}
    </ul>
  );
};

const pointer = (type: string, id: string, y: number) => {
  const event = new MouseEvent(type, {
    bubbles: true,
    clientX: 10,
    clientY: y,
    button: 0,
  });
  Object.defineProperty(event, "pointerId", { value: 1 });
  fireEvent(screen.getByRole("button", { name: `drag ${id}` }), event);
};
const shift = (id: string) => screen.getByTestId(id).style.transform;

describe("useCardReorder", () => {
  beforeEach(() => {
    // Cards 100px tall, one under the other.
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        const index = Array.from(this.parentElement?.children ?? []).indexOf(
          this,
        );
        return new DOMRect(0, index * 100, 300, 100);
      },
    );
  });

  it("lifts the card, slides the others aside, and stays put until the order is saved", () => {
    const onReorder = vi.fn();
    const { rerender } = render(
      <List ids={["a", "b", "c"]} onReorder={onReorder} />,
    );
    pointer("pointerdown", "a", 50);
    expect(screen.getByTestId("a")).toHaveAttribute(
      "data-reorder-state",
      "lifted",
    );
    pointer("pointermove", "a", 170);
    expect(shift("a")).toBe("translate(0px, 120px)");
    expect(shift("b")).toBe("translate(0px, -100px)");
    expect(shift("c")).toBe("");

    pointer("pointerup", "a", 170);
    expect(onReorder).toHaveBeenCalledWith("a", "b");
    expect(shift("a")).toBe("translate(0px, 100px)");

    rerender(<List ids={["b", "a", "c"]} onReorder={onReorder} />);
    expect([shift("a"), shift("b")]).toEqual(["", ""]);
    expect(screen.getByTestId("a")).not.toHaveAttribute("data-reorder-state");
  });

  it("puts everything back when the drag is interrupted", () => {
    const onReorder = vi.fn();
    render(<List ids={["a", "b"]} onReorder={onReorder} />);
    pointer("pointerdown", "a", 50);
    pointer("pointermove", "a", 170);
    pointer("pointercancel", "a", 170);
    expect(onReorder).not.toHaveBeenCalled();
    expect([shift("a"), shift("b")]).toEqual(["", ""]);
  });

  it("puts everything back when saving failed", () => {
    vi.useFakeTimers();
    render(<List ids={["a", "b"]} onReorder={vi.fn()} />);
    pointer("pointerdown", "a", 50);
    pointer("pointermove", "a", 170);
    pointer("pointerup", "a", 170);
    act(() => vi.advanceTimersByTime(3000));
    expect([shift("a"), shift("b")]).toEqual(["", ""]);
    vi.useRealTimers();
  });
});
