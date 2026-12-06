// Opens any diagram or picture full screen: zoom (wheel, pinch, + -), drag to move, Fit, Esc, and previous /
// next with the arrows and arrow keys. Adapted from the Jai Hind Grocery docs site's viewer. Diagrams are drawn by
// MarkdownContent.astro; this file only wraps them so they can be opened.
import { zoomAt, fit } from "./viewer-math.mjs";

type View = { scale: number; tx: number; ty: number };

const OPEN_BUTTON = '<button class="open-corner" type="button" aria-label="Open full screen">⤢ Open</button>';

/** Wraps each diagram once, so redrawing it in the other theme keeps the wrapper and its button. */
export function markDiagrams() {
  document.querySelectorAll<HTMLElement>(".sl-markdown-content pre.mermaid").forEach((pre) => {
    if (pre.closest(".viewable")) return;
    const fig = document.createElement("figure");
    fig.className = "diagram viewable";
    pre.replaceWith(fig);
    fig.append(pre);
    fig.insertAdjacentHTML("beforeend", OPEN_BUTTON);
  });
}

/** Pictures open full screen too, except ones inside links (badges) or marked data-viewer="off". */
function markImages() {
  document.querySelectorAll<HTMLImageElement>(".sl-markdown-content img").forEach((img) => {
    if (img.closest(".viewable, a") || img.dataset.viewer === "off") return;
    const holder = img.parentElement?.tagName === "PICTURE" ? img.parentElement : img;
    const fig = document.createElement("span");
    fig.className = "shot viewable";
    holder.replaceWith(fig);
    fig.append(holder);
    fig.insertAdjacentHTML("beforeend", OPEN_BUTTON);
  });
}

function buildModal() {
  const m = document.createElement("div");
  m.className = "viewer";
  m.hidden = true;
  m.setAttribute("role", "dialog");
  m.setAttribute("aria-modal", "true");
  m.setAttribute("aria-label", "Full-screen view");
  m.innerHTML = `
    <div class="viewer-box">
      <div class="viewer-bar">
        <button type="button" data-act="prev" aria-label="Previous">‹</button>
        <span class="viewer-count"></span>
        <button type="button" data-act="next" aria-label="Next">›</button>
        <span class="viewer-gap"></span>
        <button type="button" data-act="in" aria-label="Zoom in">+</button>
        <button type="button" data-act="out" aria-label="Zoom out">−</button>
        <button type="button" data-act="fit">Fit</button>
        <button type="button" data-act="close">Close ✕</button>
      </div>
      <div class="viewer-stage"><div class="viewer-content"></div></div>
      <p class="viewer-hint">Scroll or pinch to zoom, drag to move, arrow keys for next, Esc to close</p>
    </div>`;
  document.body.append(m);
  return m;
}

function setup() {
  const items = () => [...document.querySelectorAll<HTMLElement>(".viewable")];
  let modal: HTMLElement | null = null;
  let opener: HTMLElement | null = null;
  let index = 0;
  let view: View = { scale: 1, tx: 0, ty: 0 };
  let size = { w: 1, h: 1 };
  const stage = () => modal!.querySelector<HTMLElement>(".viewer-stage")!;
  const content = () => modal!.querySelector<HTMLElement>(".viewer-content")!;
  const apply = () => (content().style.transform = `translate(${view.tx}px, ${view.ty}px) scale(${view.scale})`);
  const doFit = () => {
    const s = stage();
    view = fit(size.w, size.h, s.clientWidth, s.clientHeight);
    apply();
  };

  function show(i: number) {
    const list = items();
    if (!list.length) return;
    index = (i + list.length) % list.length;
    const src = list[index];
    const c = content();
    c.innerHTML = "";
    const svg = src.querySelector("svg");
    const img = src.querySelector("img");
    if (svg) {
      const copy = svg.cloneNode(true) as SVGSVGElement;
      const vb = svg.viewBox.baseVal;
      const box = svg.getBoundingClientRect();
      size = { w: vb?.width || box.width, h: vb?.height || box.height };
      copy.removeAttribute("style");
      copy.setAttribute("width", String(size.w));
      copy.setAttribute("height", String(size.h));
      c.append(copy);
      doFit();
    } else if (img) {
      const copy = new Image();
      copy.alt = img.alt;
      copy.onload = () => {
        size = { w: copy.naturalWidth, h: copy.naturalHeight };
        doFit();
      };
      copy.src = img.currentSrc || img.src;
      c.append(copy);
    }
    modal!.querySelector(".viewer-count")!.textContent = `${index + 1} of ${list.length}`;
    modal!.classList.toggle("single", list.length < 2);
  }

  function open(i: number, from: HTMLElement) {
    modal ??= wire(buildModal());
    opener = from;
    modal.hidden = false;
    document.documentElement.classList.add("viewer-open");
    show(i);
    modal.querySelector<HTMLElement>('[data-act="close"]')!.focus();
  }
  function close() {
    if (!modal) return;
    modal.hidden = true;
    document.documentElement.classList.remove("viewer-open");
    // Back to the button that opened it, so keyboard users keep their place.
    opener?.querySelector<HTMLElement>(".open-corner")?.focus();
  }
  const zoom = (f: number, cx?: number, cy?: number) => {
    const s = stage();
    view = zoomAt(view, f, cx ?? s.clientWidth / 2, cy ?? s.clientHeight / 2);
    apply();
  };

  function wire(m: HTMLElement) {
    m.addEventListener("click", (e) => {
      const act = (e.target as HTMLElement).closest<HTMLElement>("[data-act]")?.dataset.act;
      if (act === "prev") show(index - 1);
      else if (act === "next") show(index + 1);
      else if (act === "in") zoom(1.25);
      else if (act === "out") zoom(0.8);
      else if (act === "fit") doFit();
      else if (act === "close" || e.target === m) close();
    });
    const s = m.querySelector<HTMLElement>(".viewer-stage")!;
    s.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const r = s.getBoundingClientRect();
        zoom(e.deltaY < 0 ? 1.12 : 0.89, e.clientX - r.left, e.clientY - r.top);
      },
      { passive: false },
    );
    const pts = new Map<number, { x: number; y: number }>();
    let pinch = 0;
    s.addEventListener("pointerdown", (e) => {
      s.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        pinch = Math.hypot(a.x - b.x, a.y - b.y);
      }
    });
    s.addEventListener("pointermove", (e) => {
      const prev = pts.get(e.pointerId);
      if (!prev) return;
      const now = { x: e.clientX, y: e.clientY };
      pts.set(e.pointerId, now);
      if (pts.size === 1) {
        view = { ...view, tx: view.tx + now.x - prev.x, ty: view.ty + now.y - prev.y };
        apply();
      } else if (pts.size === 2 && pinch) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        const r = s.getBoundingClientRect();
        zoom(d / pinch, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
        pinch = d;
      }
    });
    const up = (e: PointerEvent) => {
      pts.delete(e.pointerId);
      if (pts.size < 2) pinch = 0;
    };
    s.addEventListener("pointerup", up);
    s.addEventListener("pointercancel", up);
    document.addEventListener("keydown", (e) => {
      if (m.hidden) return;
      // aria-modal does not stop Tab: keep focus cycling through the viewer's own buttons until it closes.
      if (e.key === "Tab") {
        const buttons = [...m.querySelectorAll<HTMLElement>("button")].filter((b) => b.offsetParent !== null);
        const first = buttons[0];
        const last = buttons[buttons.length - 1];
        if (!m.contains(document.activeElement)) {
          e.preventDefault();
          first?.focus();
        } else if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
        return;
      }
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") show(index + 1);
      else if (e.key === "ArrowLeft") show(index - 1);
      else if (e.key === "+" || e.key === "=") zoom(1.25);
      else if (e.key === "-") zoom(0.8);
    });
    addEventListener("resize", () => !m.hidden && doFit());
    return m;
  }

  document.addEventListener("click", (e) => {
    const hit = (e.target as HTMLElement).closest<HTMLElement>(".viewable");
    if (!hit || modal?.contains(hit)) return;
    e.preventDefault();
    open(items().indexOf(hit), hit);
  });
}

markImages();
markDiagrams();
setup();
