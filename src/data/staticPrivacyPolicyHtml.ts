import {
  aiDataFlows,
  aiProviders,
  aiSection,
  contactSection,
  policySections,
  privacyHero,
  privacyStatement,
  type ContactLinkKey,
} from "./privacyPolicyContent";

/**
 * The privacy policy as plain HTML, for readers that do not run scripts: a
 * store reviewer's crawler, a search engine, a link preview. The site is a
 * script-rendered app, so without this its `/privacy` address is an empty
 * shell to them. The website build (`vite.config.ts`) writes it to
 * `dist/privacy.html`; the host serves that file at `/privacy`, and the app
 * replaces it as soon as it starts, so people with scripts see the real page.
 *
 * The words come from `privacyPolicyContent.ts`, the same file the page reads,
 * so the two cannot drift apart. No aliased imports: the build config loads it.
 */

const PRIVACY_URL = "https://vaulted.money/privacy";
const PRIVACY_TITLE = "Privacy Policy — Vaulted Money";
const PRIVACY_DESCRIPTION =
  "How Vaulted Money handles your data: nothing is collected by the developer, records stay on your device, and nothing is sent to a third-party AI service unless you allow it.";

// Mirrors `contactLinks` in the page, which imports the same constants.
const CONTACT_LINKS: Record<ContactLinkKey, string> = {
  repo: "https://github.com/nrajesh/vaulted.money/",
  issues: "https://github.com/nrajesh/vaulted.money/issues",
  security: "https://github.com/nrajesh/vaulted.money/security/policy",
};

const escapeHtml = (text: string): string =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const paragraphs = (items: string[]): string =>
  items.map((item) => `<p>${escapeHtml(item)}</p>`).join("\n");

const bullets = (items: string[]): string =>
  `<ul>\n${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("\n")}\n</ul>`;

/** The policy body, from its headline to the contact links. */
export const renderStaticPrivacyPolicy = (): string => {
  const sections = policySections
    .map(
      (section) =>
        `<section>\n<h2>${escapeHtml(section.title)}</h2>\n${paragraphs(section.body)}\n</section>`,
    )
    .join("\n");

  const flows = aiDataFlows
    .map(
      (flow) =>
        `<tr><th scope="row">${escapeHtml(flow.when)}</th><td>${escapeHtml(flow.what)}</td><td>${escapeHtml(flow.who)}</td></tr>`,
    )
    .join("\n");

  const providers = aiProviders
    .map(
      (provider) =>
        `<li><strong>${escapeHtml(provider.name)}</strong> <code>${escapeHtml(provider.address)}</code> <a href="${escapeHtml(provider.policyUrl)}">privacy policy</a></li>`,
    )
    .concat(
      `<li><strong>${escapeHtml(aiSection.customProvider.label)}</strong> ${escapeHtml(aiSection.customProvider.text)}</li>`,
    )
    .join("\n");

  const contact = contactSection.cards
    .map(
      (card) =>
        `<li><a href="${escapeHtml(CONTACT_LINKS[card.key])}">${escapeHtml(card.title)}</a>: ${escapeHtml(card.text)}</li>`,
    )
    .join("\n");

  return `<main>
<h1>${escapeHtml(privacyHero.title)}</h1>
${paragraphs(privacyHero.paragraphs)}
<h2>${escapeHtml(privacyStatement.title)}</h2>
${paragraphs(privacyStatement.paragraphs)}
${sections}
<section id="${aiSection.id}">
<h2>${escapeHtml(aiSection.title)}</h2>
<p>${escapeHtml(aiSection.intro)}</p>
<h3>${escapeHtml(aiSection.flowsHeading)}</h3>
<table>
<thead><tr>${aiSection.flowColumns.map((column) => `<th scope="col">${escapeHtml(column)}</th>`).join("")}</tr></thead>
<tbody>
${flows}
</tbody>
</table>
<p><strong>${escapeHtml(aiSection.neverSent.label)}</strong> ${escapeHtml(aiSection.neverSent.text)}</p>
<h3>${escapeHtml(aiSection.providersHeading)}</h3>
<p>${escapeHtml(aiSection.providersIntro)}</p>
<ul>
${providers}
</ul>
<h3>${escapeHtml(aiSection.permissionHeading)}</h3>
${bullets(aiSection.permissionPoints)}
<h3>${escapeHtml(aiSection.protectionHeading)}</h3>
${bullets(aiSection.protectionPoints)}
<h3>${escapeHtml(aiSection.afterHeading)}</h3>
${paragraphs(aiSection.afterParagraphs)}
<h3>${escapeHtml(aiSection.agentHeading)}</h3>
<p>${escapeHtml(aiSection.agentParagraph)}</p>
</section>
<section>
<h2>${escapeHtml(contactSection.title)}</h2>
<ul>
${contact}
</ul>
</section>
</main>`;
};

/**
 * Turns the built `index.html` into the static privacy page: the same scripts
 * and styles (so the app still starts and takes over), with the policy inside
 * the empty root element and this page's own title, description and address.
 */
export const buildStaticPrivacyPage = (indexHtml: string): string => {
  const withBody = indexHtml.replace(
    '<div id="root"></div>',
    `<div id="root">\n${renderStaticPrivacyPolicy()}\n</div>`,
  );
  if (withBody === indexHtml) {
    throw new Error(
      'Static privacy page: <div id="root"></div> not found in index.html',
    );
  }
  return withBody
    .replace(/<title>[^<]*<\/title>/, `<title>${PRIVACY_TITLE}</title>`)
    .replace(
      /(<meta name="description" content=")[^"]*(")/,
      `$1${escapeHtml(PRIVACY_DESCRIPTION)}$2`,
    )
    .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${PRIVACY_URL}$2`)
    .replace(
      /(<meta property="og:url" content=")[^"]*(")/,
      `$1${PRIVACY_URL}$2`,
    );
};
