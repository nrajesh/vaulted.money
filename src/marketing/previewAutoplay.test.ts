import { afterEach, describe, expect, it, vi } from "vitest";
import {
  PREVIEW_STORY,
  pretendNow,
  runPreviewStory,
  type PreviewApi,
} from "./previewAutoplay";

const fakeApi = (): PreviewApi & { calls: string[] } => {
  const calls: string[] = [];
  return {
    calls,
    navigate: vi.fn((path: string) => {
      calls.push(`goto ${path}`);
    }),
    click: vi.fn(async (role: string, name: string) => {
      calls.push(`click ${role} ${name}`);
    }),
    type: vi.fn(async (text: string) => {
      calls.push(`type ${text}`);
    }),
    wait: vi.fn(async () => {}),
  };
};

describe("runPreviewStory", () => {
  it("opens the Overview dashboard first", async () => {
    const api = fakeApi();
    await runPreviewStory(PREVIEW_STORY, api);
    expect(api.calls[0]).toBe("goto /dashboard");
  });

  it("types the search sentence, spelled correctly", async () => {
    const api = fakeApi();
    await runPreviewStory(PREVIEW_STORY, api);
    const typed = (api.type as ReturnType<typeof vi.fn>).mock.calls
      .map((call) => call[0])
      .join("");
    expect(typed).toBe("groceries in checking last month over 25");
  });

  it("visits the story's screens in order", async () => {
    const api = fakeApi();
    await runPreviewStory(PREVIEW_STORY, api);
    const visits = api.calls.filter((c) => c.startsWith("goto"));
    expect(visits).toEqual([
      "goto /dashboard",
      "goto /transactions",
      "goto /budgets",
      "goto /calendar",
      "goto /ai-providers",
    ]);
  });

  it("applies the search and closes it so the list shows the result", async () => {
    const api = fakeApi();
    await runPreviewStory(PREVIEW_STORY, api);
    const typed = api.calls.map((c) => c.startsWith("type ")).lastIndexOf(true);
    const apply = api.calls.indexOf("click option Apply all…");
    const done = api.calls.indexOf("click button Done");
    expect(apply).toBeGreaterThan(typed);
    expect(done).toBeGreaterThan(apply);
  });

  it("starts one scene per screen, for the chapter cards", () => {
    const scenes = PREVIEW_STORY.filter((s) => s.do === "scene");
    const visits = PREVIEW_STORY.filter((s) => s.do === "goto");
    expect(scenes).toHaveLength(visits.length);
    expect(PREVIEW_STORY[0]).toEqual({ do: "scene" });
  });

  it("shows the calendar day's income after tapping the day", async () => {
    const steps = PREVIEW_STORY.map((s) => s.do);
    const day = PREVIEW_STORY.findIndex(
      (s) => s.do === "click" && s.role === "calendarDay",
    );
    expect(day).toBeGreaterThan(-1);
    expect(steps.indexOf("revealIncome")).toBeGreaterThan(day);
  });

  it("marks the page when the story is done, for the recorder", async () => {
    document.title = "Vaulted Money";
    await runPreviewStory(PREVIEW_STORY, fakeApi());
    expect(document.title).toBe("preview:done");
  });

  it("lasts no more than 30 seconds of waiting", () => {
    const waited = PREVIEW_STORY.filter((s) => s.do === "wait").reduce(
      (sum, s) => sum + (s.do === "wait" ? s.ms : 0),
      0,
    );
    expect(waited).toBeGreaterThanOrEqual(15_000);
    expect(waited).toBeLessThanOrEqual(28_000);
  });

  it("clears the search through the phone's Filters sheet", async () => {
    const api = fakeApi();
    await runPreviewStory(PREVIEW_STORY, api);
    const open = api.calls.indexOf("click button Filters…");
    expect(api.calls.slice(open, open + 3)).toEqual([
      "click button Filters…",
      "click button Reset filters",
      "click button Done",
    ]);
  });
});

describe("pretendNow", () => {
  const RealDate = Date;
  const realRandom = Math.random;
  afterEach(() => {
    window.Date = RealDate;
    Math.random = realRandom;
  });

  it("moves the clock and leaves written dates alone", () => {
    const letTimeRun = pretendNow("2026-12-18T10:00:00", 0.6);
    expect(Math.random()).toBe(0.6);
    expect(Date.now()).toBe(new RealDate("2026-12-18T10:00:00").getTime());
    letTimeRun();
    expect(Math.random).toBe(realRandom);
    expect(new Date().toDateString()).toBe("Fri Dec 18 2026");
    expect(new Date(Date.now()).getHours()).toBe(10);
    expect(new Date(2020, 1, 3).getFullYear()).toBe(2020);
    expect(new Date()).toBeInstanceOf(Date);
  });

  it("does nothing without a date", () => {
    pretendNow(undefined, 5);
    expect(Date).toBe(RealDate);
  });
});
