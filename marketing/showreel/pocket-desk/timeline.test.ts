import { describe, expect, it } from "vitest";
// @ts-expect-error plain ES module without type declarations
import * as film from "./timeline.mjs";
// @ts-expect-error plain ES module without type declarations
import * as mainFilm from "../vault/timeline.mjs";
// @ts-expect-error plain ES module without type declarations
import { findAntiGoals } from "../../shared/antiGoals.mjs";

type Scene = {
  id: string;
  start: number;
  end: number;
  headline: string;
  note?: string;
  label?: string;
};
const scenes = film.CHAPTERS as Scene[];
const { M, C } = film;

describe("pocket and desk timeline", () => {
  it("is thirty seconds, scenes back to back", () => {
    expect(film.DURATION).toBeCloseTo(30, 6);
    for (let i = 1; i < scenes.length; i++)
      expect(scenes[i].start).toBeCloseTo(scenes[i - 1].end, 6);
  });

  it("shows the product within three seconds", () => {
    expect(M.paid).toBeLessThan(M.phoneUp);
    expect(M.phoneUp).toBeLessThan(2);
  });

  it("ends on the same card as the main film", () => {
    expect(film.TAGLINE).toBe(mainFilm.TAGLINE);
    expect(film.BADGES).toEqual(mainFilm.BADGES);
    expect(film.ACTION).toBe(mainFilm.COPY.action);
  });

  it("keeps every moment inside its scene", () => {
    expect(M.scanRead).toBeLessThan(M.scanReview);
    expect(M.scanReview).toBeLessThan(M.scanAdded);
    expect(M.scanAdded).toBeLessThan(C.scan.end);
    expect(M.flip).toBeLessThan(M.laptopIn);
    expect(M.laptopIn).toBeLessThan(C.turn.end);
    expect(M.askAnswer + 1).toBeLessThan(C.ask.end);
    expect(M.scriptReply + 1).toBeLessThan(C.script.end);
  });

  it("never claims AI is only on the desktop", () => {
    // Phones sort categories with a cloud key: name agents, or the computer.
    for (const { note } of scenes)
      if (note && /\bAI\b/.test(note))
        expect(note).toMatch(/AI agent|your own computer/);
    const words = scenes
      .map((s) => `${s.label ?? ""} ${s.headline} ${s.note ?? ""}`)
      .join(" ");
    expect(findAntiGoals(`${words} ${film.ACTION}`, "mac")).toEqual([]);
    expect(words).not.toMatch(/\u2014/);
  });
});
