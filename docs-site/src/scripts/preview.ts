// Apture-style hover cards: a link to another docs page shows a short preview of it on hover or keyboard focus
// (the linked section, else the page's first paragraph), with "Read more". Adapted from the Jai Hind Grocery docs
// site. Mouse and keyboard only: on touch screens a tap simply follows the link.
const cache = new Map<string, Promise<Document | null>>();
let card: HTMLElement | null = null;
let current: HTMLAnchorElement | null = null;
let showTimer = 0;
let hideTimer = 0;

const SCOPE = ".sl-markdown-content a[href^='/']";
const SKIP = ".sl-anchor-link, .viewable";

function eligible(a: Element | null): a is HTMLAnchorElement {
  if (!(a instanceof HTMLAnchorElement) || !a.matches(SCOPE) || a.closest(SKIP)) return false;
  const url = new URL(a.href);
  // Downloads (openapi.json) and the generated API reference have no short text worth a card.
  if (/\.[a-z]+$/i.test(url.pathname) || url.pathname.startsWith("/api-reference/")) return false;
  return url.pathname !== location.pathname;
}

function load(path: string) {
  if (!cache.has(path)) {
    cache.set(
      path,
      fetch(path)
        .then((r) => (r.ok ? r.text() : Promise.reject()))
        .then((t) => new DOMParser().parseFromString(t, "text/html"))
        .catch(() => null),
    );
  }
  return cache.get(path)!;
}

const MAX_BULLETS = 3;
function trim(body: HTMLElement) {
  for (const list of body.querySelectorAll("ul, ol")) {
    [...list.children].slice(MAX_BULLETS).forEach((li) => li.remove());
  }
}

/** The part of the target page worth showing: the linked section, else the first paragraph. */
function extract(doc: Document, hash: string) {
  const content = doc.querySelector(".sl-markdown-content");
  if (!content) return null;
  const body = document.createElement("div");
  if (hash) {
    const h = doc.getElementById(decodeURIComponent(hash));
    if (h) {
      const start = h.closest(".sl-heading-wrapper") ?? h;
      let n = start.nextElementSibling;
      while (n && body.childElementCount < 2 && !/^H[1-6]$/.test(n.tagName) && !n.classList.contains("sl-heading-wrapper")) {
        // Cards hold words only: code, tables and diagrams stay on the page itself.
        if (n.matches("p, ul, ol")) body.append(n.cloneNode(true));
        n = n.nextElementSibling;
      }
      if (body.childElementCount) {
        trim(body);
        return { title: h.textContent?.trim() ?? "", body };
      }
    }
  }
  const first = [...content.querySelectorAll(":scope > p")].find((p) => (p.textContent ?? "").trim().length > 40);
  if (!first) return null;
  body.append(first.cloneNode(true));
  return { title: doc.querySelector("h1")?.textContent?.trim() ?? "", body };
}

function place(a: HTMLElement, el: HTMLElement) {
  const r = a.getBoundingClientRect();
  const w = Math.min(360, innerWidth - 24);
  el.style.width = `${w}px`;
  el.style.left = `${Math.max(12, Math.min(r.left + scrollX, scrollX + innerWidth - w - 12))}px`;
  el.style.top = "0px";
  const h = el.offsetHeight;
  const below = r.bottom + 8 + h < innerHeight;
  el.style.top = `${(below ? r.bottom + 8 : r.top - h - 8) + scrollY}px`;
}

function hide() {
  card?.remove();
  card = null;
  current = null;
}

async function show(a: HTMLAnchorElement) {
  const url = new URL(a.href);
  const doc = await load(url.pathname);
  if (current !== a || !doc) return;
  const part = extract(doc, url.hash.slice(1));
  if (!part || current !== a) return;
  card?.remove();
  card = document.createElement("div");
  card.className = "peek";
  card.setAttribute("role", "tooltip");
  // Links inside the preview are copies: the reader follows "Read more" or the original link instead.
  part.body.querySelectorAll("a").forEach((link) => link.setAttribute("tabindex", "-1"));
  const title = document.createElement("p");
  title.className = "peek-title";
  title.textContent = part.title;
  const more = document.createElement("a");
  more.className = "peek-more";
  more.href = a.href;
  more.textContent = "Read more →";
  card.append(title, part.body, more);
  card.addEventListener("pointerenter", () => clearTimeout(hideTimer));
  card.addEventListener("pointerleave", () => (hideTimer = window.setTimeout(hide, 150)));
  document.body.append(card);
  place(a, card);
}

function start(a: HTMLAnchorElement, delay = 250) {
  clearTimeout(hideTimer);
  clearTimeout(showTimer);
  if (current === a && card) return;
  current = a;
  showTimer = window.setTimeout(() => show(a), delay);
}

document.addEventListener("pointerover", (e) => {
  if ((e as PointerEvent).pointerType !== "mouse") return;
  const a = (e.target as Element).closest("a");
  if (eligible(a)) start(a);
});
document.addEventListener("pointerout", (e) => {
  const a = (e.target as Element).closest("a");
  if (a && a === current) {
    clearTimeout(showTimer);
    hideTimer = window.setTimeout(hide, 150);
  }
});
document.addEventListener("focusin", (e) => {
  const a = e.target as Element;
  if (eligible(a)) start(a, 0);
});
document.addEventListener("focusout", () => (hideTimer = window.setTimeout(hide, 150)));
document.addEventListener("keydown", (e) => e.key === "Escape" && hide());
document.addEventListener("click", (e) => {
  if (card && !card.contains(e.target as Node)) hide();
});
