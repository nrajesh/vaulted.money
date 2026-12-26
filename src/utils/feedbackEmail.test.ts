import { describe, expect, it } from "vitest";
import { buildFeedbackEmail } from "./feedbackLinks";

describe("feedback by email", () => {
  it("fills in the subject, screen and version", () => {
    const url = new URL(
      buildFeedbackEmail("bug", {
        pathname: "/accounts",
        environment: {
          channel: "Web App",
          version: "2.6.1",
          os: "iOS",
          browser: "Safari",
        },
        build: "42",
      }),
    );
    expect(url.protocol).toBe("mailto:");
    expect(url.pathname).toBe("apps@imaginest.nl");
    const params = new URLSearchParams(url.search);
    expect(params.get("subject")).toBe("[Vaulted Money 2.6.1] Bug report");
    expect(params.get("body")).toContain("Screen: /accounts");
    expect(params.get("body")).toContain("build 42");
    // Mail apps show "+" literally, so spaces must travel as %20.
    expect(url.search).not.toContain("+");
  });
});
