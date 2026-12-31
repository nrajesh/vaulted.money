import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "@/components/theme-provider";
import HomePage from "./HomePage";

const renderHome = () =>
  render(
    <ThemeProvider defaultTheme="light" storageKey="test-theme">
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    </ThemeProvider>,
  );

const setReadyState = (state: DocumentReadyState) =>
  Object.defineProperty(document, "readyState", {
    configurable: true,
    get: () => state,
  });

let reducedMotion = false;

describe("homepage film", () => {
  const play = vi.fn(() => Promise.resolve());

  beforeEach(() => {
    reducedMotion = false;
    play.mockClear();
    vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(play);
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query.includes("reduced-motion") && reducedMotion,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
    }));
    setReadyState("interactive");
  });

  afterEach(() => {
    Reflect.deleteProperty(document, "readyState");
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("does not fetch the film until the page has loaded, then plays it", () => {
    renderHome();
    const film = screen.getByLabelText("Vaulted Money product film");
    expect(film).toHaveAttribute("preload", "none");
    expect(film).not.toHaveAttribute("autoplay");
    expect(play).not.toHaveBeenCalled();

    act(() => {
      window.dispatchEvent(new Event("load"));
    });
    expect(play).toHaveBeenCalledTimes(1);
  });

  it("plays at once when the page had already loaded", () => {
    setReadyState("complete");
    renderHome();
    expect(play).toHaveBeenCalledTimes(1);
  });

  it("never starts by itself for people who asked for less motion", () => {
    reducedMotion = true;
    renderHome();
    act(() => {
      window.dispatchEvent(new Event("load"));
    });
    expect(play).not.toHaveBeenCalled();
  });

  it("opens How it differs with the phone and desktop film, fetched on play", () => {
    renderHome();
    const film = screen.getByLabelText("Phone or desktop, in 30 seconds");
    expect(film).toHaveAttribute("preload", "none");
    fireEvent.click(
      screen.getByRole("button", {
        name: "Play video: Phone or desktop, in 30 seconds",
      }),
    );
    expect(play.mock.contexts).toContain(film);
  });
});
