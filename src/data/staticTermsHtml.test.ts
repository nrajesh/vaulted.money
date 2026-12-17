import { describe, expect, it } from "vitest";
import { buildStaticTermsPage, renderStaticTerms } from "./staticTermsHtml";

describe("static terms page", () => {
  it("carries the liability and backup wording as plain HTML", () => {
    const html = renderStaticTerms();
    expect(html).toContain("<h1>");
    expect(html).toContain("Making backups is your responsibility");
    expect(html).toContain("As far as the law allows, Imaginest is not liable");
    expect(html).toContain("intent or gross negligence");
    expect(html).not.toContain("{{");
  });

  it("fills the empty root and sets its own title and address", () => {
    const shell =
      '<html><head><title>x</title><meta name="description" content="d"><link rel="canonical" href="c"><meta property="og:url" content="u"></head><body><div id="root"></div></body></html>';
    const page = buildStaticTermsPage(shell);
    expect(page).toContain("<title>Terms of use - Vaulted Money</title>");
    expect(page).toContain('href="https://vaulted.money/terms"');
    expect(page).toContain("Using Vaulted Money");
  });

  it("refuses an index.html without a root", () => {
    expect(() => buildStaticTermsPage("<html></html>")).toThrow();
  });
});
