import { describe, expect, it, vi } from "vitest";
import { fireEvent, render } from "@testing-library/react";
import { isPullDown, usePullToSync } from "./usePullToSync";

const Probe = ({
  enabled = true,
  busy = false,
  onPull,
}: {
  enabled?: boolean;
  busy?: boolean;
  onPull: () => void;
}) => {
  const distance = usePullToSync({ enabled, busy, onPull });
  return (
    <div>
      <input aria-label="field" />
      <div data-swipe-surface data-testid="card">
        card
      </div>
      <span data-testid="distance">{distance}</span>
    </div>
  );
};

const touch = (y: number, x = 100) => ({
  touches: [{ clientX: x, clientY: y }],
});
const pull = (target: Element, from: number, to: number, x = 100) => {
  fireEvent.touchStart(target, touch(from, x));
  fireEvent.touchMove(target, touch(to, x));
  fireEvent.touchEnd(target);
};

describe("isPullDown", () => {
  it("accepts mostly vertical downward drags only", () => {
    expect(isPullDown(100, 100, 105, 200)).toBe(true);
    expect(isPullDown(100, 100, 100, 50)).toBe(false);
    expect(isPullDown(100, 100, 200, 140)).toBe(false);
  });
});

describe("usePullToSync", () => {
  it("syncs when a pull from the top goes far enough", () => {
    const onPull = vi.fn();
    const { container } = render(<Probe onPull={onPull} />);
    pull(container, 50, 200);
    expect(onPull).toHaveBeenCalledTimes(1);
  });

  it("ignores a short pull", () => {
    const onPull = vi.fn();
    const { container } = render(<Probe onPull={onPull} />);
    pull(container, 50, 90);
    expect(onPull).not.toHaveBeenCalled();
  });

  it("does nothing while a sync is running or sync is off", () => {
    const onPull = vi.fn();
    const busy = render(<Probe busy onPull={onPull} />);
    pull(busy.container, 50, 200);
    busy.unmount();
    const off = render(<Probe enabled={false} onPull={onPull} />);
    pull(off.container, 50, 200);
    expect(onPull).not.toHaveBeenCalled();
  });

  it("leaves text fields and swipeable cards alone", () => {
    const onPull = vi.fn();
    const { getByLabelText, getByTestId } = render(<Probe onPull={onPull} />);
    pull(getByLabelText("field"), 50, 200);
    pull(getByTestId("card"), 50, 200);
    expect(onPull).not.toHaveBeenCalled();
  });

  it("does not count a pull that starts on a scrolled page", () => {
    const onPull = vi.fn();
    const { container } = render(<Probe onPull={onPull} />);
    Object.defineProperty(window, "scrollY", { value: 40, configurable: true });
    pull(container, 50, 200);
    Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
    expect(onPull).not.toHaveBeenCalled();
  });

  it("does not count a sideways drag", () => {
    const onPull = vi.fn();
    const { container } = render(<Probe onPull={onPull} />);
    fireEvent.touchStart(container, touch(50, 20));
    fireEvent.touchMove(container, touch(200, 300));
    fireEvent.touchEnd(container);
    expect(onPull).not.toHaveBeenCalled();
  });
});
