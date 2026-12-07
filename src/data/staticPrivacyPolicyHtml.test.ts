import { describe, expect, it } from "vitest";
import {
  aiDataFlows,
  aiProviders,
  aiSection,
  contactSection,
  policySections,
  privacyHero,
  privacyStatement,
} from "./privacyPolicyContent";
import {
  buildStaticPrivacyPage,
  renderStaticPrivacyPolicy,
} from "./staticPrivacyPolicyHtml";

const escape = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/**
 * App Review reads the privacy policy with more than a browser: a reader that
 * runs no scripts must still find what is collected, what goes to a third-party
 * AI, to whom, with whose permission, and how to withdraw or delete.
 */
describe("static privacy policy (for readers that run no scripts)", () => {
  const html = renderStaticPrivacyPolicy();

  it("contains every sentence of the policy the page shows", () => {
    const sentences = [
      ...privacyHero.paragraphs,
      ...privacyStatement.paragraphs,
      ...policySections.flatMap((section) => [section.title, ...section.body]),
      aiSection.intro,
      aiSection.neverSent.text,
      aiSection.providersIntro,
      aiSection.customProvider.text,
      ...aiSection.permissionPoints,
      ...aiSection.protectionPoints,
      ...aiSection.afterParagraphs,
      aiSection.agentParagraph,
      ...aiDataFlows.flatMap((flow) => [flow.when, flow.what, flow.who]),
      ...contactSection.cards.map((card) => card.text),
    ];
    for (const sentence of sentences) {
      expect(html).toContain(escape(sentence));
    }
  });

  it("names the third-party AI section, each provider, its address and policy", () => {
    expect(html).toContain(`<h2>${aiSection.title}</h2>`);
    for (const provider of aiProviders) {
      expect(html).toContain(provider.name);
      expect(html).toContain(`<code>${provider.address}</code>`);
      expect(html).toContain(`href="${provider.policyUrl}"`);
    }
  });

  it("says what is collected, how long it is kept, and how to withdraw or delete", () => {
    expect(html).toContain("The developer of Vaulted Money collects nothing");
    expect(html).toContain("Retention, deletion and withdrawing consent");
    expect(html).toContain("Withdraw permission");
    expect(html).toContain(
      "We expect each provider to give this data the same or equal protection",
    );
  });

  it("is plain HTML: no script, and nothing in it is left unescaped", () => {
    expect(html).not.toMatch(/<script/i);
    expect(html).not.toContain("&apos;");
  });
});

describe("buildStaticPrivacyPage", () => {
  const index = `<!doctype html><html><head><title>Vaulted Money — home</title>
<meta name="description" content="Home page" />
<link rel="canonical" href="https://vaulted.money/" />
<meta property="og:url" content="https://vaulted.money/" />
<script type="module" src="./assets/index-abc.js"></script></head>
<body><div id="root"></div></body></html>`;

  it("puts the policy in the root element and keeps the app's scripts", () => {
    const page = buildStaticPrivacyPage(index);
    expect(page).toContain('<div id="root">\n<main>');
    expect(page).toContain("./assets/index-abc.js");
    expect(page).toContain("collects nothing");
  });

  it("gives the page its own title, description and address", () => {
    const page = buildStaticPrivacyPage(index);
    expect(page).toContain("<title>Privacy Policy — Vaulted Money</title>");
    expect(page).toContain(
      '<link rel="canonical" href="https://vaulted.money/privacy" />',
    );
    expect(page).toContain(
      '<meta property="og:url" content="https://vaulted.money/privacy" />',
    );
    expect(page).not.toContain('content="Home page"');
  });

  it("fails loudly if the root element changes, instead of shipping an empty page", () => {
    expect(() => buildStaticPrivacyPage("<html><body></body></html>")).toThrow(
      /not found/,
    );
  });
});
