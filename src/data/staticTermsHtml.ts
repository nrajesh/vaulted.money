import { termsOfUse } from "../i18n/areas/termsOfUse";
import {
  TERMS_LAST_UPDATED,
  termsSections,
  termsSummaryKeys,
} from "./termsContent";

/**
 * The Terms of use as plain HTML (English), for readers that do not run
 * scripts: a store reviewer's crawler, a search engine, a link preview. Same
 * idea as `staticPrivacyPolicyHtml.ts`: the website build writes it to
 * `dist/terms.html`, the host serves it at `/terms`, and the app replaces it
 * as soon as it starts. The words come from the English translations the page
 * reads, so the two cannot drift apart. No aliased imports: the build config
 * loads it.
 */

const TERMS_URL = "https://vaulted.money/terms";
const TERMS_TITLE = "Terms of use - Vaulted Money";
const TERMS_DESCRIPTION =
  "Terms of use for Vaulted Money: the app is provided as it is, backups and access to your devices are your responsibility, and nothing here is financial, tax or legal advice.";

type Tree = { [key: string]: string | Tree };

const english = (termsOfUse.en as Tree).terms as Tree;

/** Looks up a `terms.…` key in the English text. */
const text = (key: string): string => {
  let node: string | Tree | undefined = english;
  for (const part of key.replace(/^terms\./, "").split(".")) {
    node = typeof node === "object" ? node[part] : undefined;
  }
  if (typeof node !== "string") {
    throw new Error(`Static terms page: missing text ${key}`);
  }
  return node;
};

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const bullets = (keys: string[]): string =>
  `<ul>\n${keys.map((key) => `<li>${escapeHtml(text(key))}</li>`).join("\n")}\n</ul>`;

export const renderStaticTerms = (): string => {
  const date = new Intl.DateTimeFormat("en", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(TERMS_LAST_UPDATED));
  const sections = termsSections
    .map(
      (section) =>
        `<section>\n<h2>${escapeHtml(text(`terms.sections.${section.id}.title`))}</h2>\n${bullets(section.points)}\n</section>`,
    )
    .join("\n");

  return `<main>
<h1>${escapeHtml(text("terms.hero.title"))}</h1>
<p>${escapeHtml(text("terms.hero.updated").replace("{{date}}", date))}</p>
<h2>${escapeHtml(text("terms.summary.title"))}</h2>
${bullets(termsSummaryKeys)}
${sections}
</main>`;
};

/** Turns the built `index.html` into the static terms page. */
export const buildStaticTermsPage = (indexHtml: string): string => {
  const withBody = indexHtml.replace(
    '<div id="root"></div>',
    `<div id="root">\n${renderStaticTerms()}\n</div>`,
  );
  if (withBody === indexHtml) {
    throw new Error(
      'Static terms page: <div id="root"></div> not found in index.html',
    );
  }
  return withBody
    .replace(/<title>[^<]*<\/title>/, `<title>${TERMS_TITLE}</title>`)
    .replace(
      /(<meta name="description" content=")[^"]*(")/,
      `$1${escapeHtml(TERMS_DESCRIPTION)}$2`,
    )
    .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${TERMS_URL}$2`)
    .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${TERMS_URL}$2`);
};
