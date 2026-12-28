/**
 * Full-screen scenes for the phone videos: words on the left, a phone (or the
 * kiosk drawing) on the right. The words are large because most people watch
 * these on a phone, about 330px wide.
 *
 * The phone's frame is a drawing. What it shows is a recording of the real
 * app, made on a simulator, an emulator or a real phone (see README.md).
 */
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const CSS = `
  #scene{position:fixed;inset:0;z-index:2147483640;overflow:hidden;color:#f8fafc;font-family:Inter,system-ui,sans-serif;
    background:radial-gradient(ellipse at 72% 40%,#173049 0%,#0a1020 72%)}
  #scene .words{position:absolute;left:96px;top:0;bottom:0;width:860px;display:flex;flex-direction:column;justify-content:center;gap:34px}
  #scene .tag{align-self:flex-start;padding:12px 26px;border-radius:999px;border:2px solid rgba(94,234,212,.5);
    background:rgba(8,12,24,.7);font-size:34px;font-weight:600;line-height:1.1;color:#ccfbf1}
  #scene .say{font-size:92px;font-weight:800;line-height:1.08;letter-spacing:-.03em;text-wrap:balance}
  #scene .say b{display:block;background:linear-gradient(90deg,#5eead4,#38bdf8);-webkit-background-clip:text;background-clip:text;color:transparent}
  #scene .words>*{opacity:0;transform:translateY(18px);transition:opacity var(--t) ease,transform var(--t) ease}
  #scene .words.on>*{opacity:1;transform:none}
  #scene .stage{position:absolute;inset:0;opacity:0;transition:opacity var(--t) ease}
  #scene .stage.on{opacity:1}
  #scene .phone{position:absolute;left:1056px;top:0;padding:18px;background:#05070d;border-radius:118px;
    box-shadow:0 30px 90px rgba(0,0,0,.6),inset 0 0 0 3px #334155;transform-origin:50% 0;transition:transform var(--pan) cubic-bezier(.6,0,.3,1)}
  #scene .phone video{display:block;width:720px;border-radius:100px;background:#000}
  #scene .phone.android{border-radius:84px}
  #scene .phone.android video{border-radius:66px}
  #scene .dot{position:absolute;width:96px;height:96px;margin:-48px 0 0 -48px;border-radius:50%;background:rgba(251,146,60,.5);
    border:7px solid #fb923c;animation:tapDot calc(.55s*var(--k)) ease-out both;pointer-events:none}
  @keyframes tapDot{0%{transform:scale(1.35);opacity:0}30%{transform:scale(.8);opacity:1}55%{transform:scale(.8);opacity:1}100%{transform:scale(1.2);opacity:0}}
  /* Kiosk drawing */
  #scene .kiosk{position:absolute;right:40px;top:90px;width:900px;height:900px;overflow:visible}
  #scene .kiosk .card{animation:tapCard calc(3.6s*var(--k)) cubic-bezier(.5,0,.2,1) both}
  #scene .kiosk .due{animation:fadeOut calc(.25s*var(--k)) linear calc(1.75s*var(--k)) both}
  #scene .kiosk .paid{animation:fadeIn calc(.25s*var(--k)) linear calc(1.85s*var(--k)) both}
  #scene .kiosk .steam path{animation:steam calc(2.4s*var(--k)) ease-in-out infinite alternate}
  @keyframes tapCard{0%{transform:translate(330px,250px) rotate(14deg)}42%{transform:translate(0,0)}60%{transform:translate(0,0)}100%{transform:translate(250px,190px) rotate(10deg)}}
  @keyframes fadeOut{to{opacity:0}} @keyframes fadeIn{from{opacity:0}to{opacity:1}}
  @keyframes steam{from{transform:translateY(8px);opacity:.25}to{transform:translateY(-10px);opacity:.8}}`;

/** An invented coffee kiosk and a plain bank card: no brands, and clearly a drawing. */
const kiosk = (
  amount,
) => `<svg class="kiosk" viewBox="0 0 900 900" aria-hidden="true">
  <defs><linearGradient id="kc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#38bdf8"/><stop offset="1" stop-color="#0f766e"/></linearGradient>
  <clipPath id="ka"><path d="M70 120h760v70a47.5 47.5 0 0 1-95 0a47.5 47.5 0 0 1-95 0a47.5 47.5 0 0 1-95 0a47.5 47.5 0 0 1-95 0a47.5 47.5 0 0 1-95 0a47.5 47.5 0 0 1-95 0a47.5 47.5 0 0 1-95 0a47.5 47.5 0 0 1-95 0z"/></clipPath></defs>
  <rect x="104" y="180" width="692" height="470" rx="10" fill="#10233a"/>
  <rect x="104" y="180" width="22" height="640" fill="#27425f"/><rect x="774" y="180" width="22" height="640" fill="#27425f"/>
  <g clip-path="url(#ka)">${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect x="${70 + i * 95}" y="110" width="95" height="140" fill="${i % 2 ? "#f1f5f9" : "#fb923c"}"/>`).join("")}</g>
  <rect x="300" y="40" width="300" height="86" rx="16" fill="#0b1728" stroke="#fb923c" stroke-width="5"/>
  <text x="450" y="99" text-anchor="middle" font-size="46" font-weight="800" fill="#fde68a" font-family="Inter,system-ui,sans-serif" letter-spacing="5">COFFEE</text>
  <g><rect x="160" y="330" width="230" height="10" rx="5" fill="#27425f"/><rect x="180" y="282" width="34" height="48" rx="6" fill="#5eead4" opacity=".55"/><rect x="226" y="294" width="34" height="36" rx="6" fill="#fb923c" opacity=".6"/><rect x="272" y="276" width="34" height="54" rx="6" fill="#38bdf8" opacity=".5"/></g>
  <rect x="60" y="640" width="780" height="40" rx="10" fill="#c08457"/><rect x="90" y="680" width="720" height="180" fill="#7c4a2d"/>
  ${[0, 1, 2, 3, 4]
    .map(
      (i) =>
        `<rect x="${234 + i * 144}" y="680" width="5" height="180" fill="#5f3722"/>`,
    )
    .slice(0, 4)
    .join("")}
  <g class="steam" fill="none" stroke="#e2e8f0" stroke-width="8" stroke-linecap="round"><path d="M232 452q-16-22 0-44t0-44"/><path d="M272 452q-16-22 0-44t0-44"/></g>
  <path d="M184 490h136l-16 150h-104z" fill="#f8fafc"/><rect x="174" y="470" width="156" height="26" rx="9" fill="#cbd5e1"/><path d="M191 545h122l-6 56h-110z" fill="#fb923c"/>
  <g><rect x="440" y="370" width="230" height="280" rx="26" fill="#1e293b" stroke="#64748b" stroke-width="5"/>
    <rect x="462" y="394" width="186" height="112" rx="12" fill="#d1fae5"/>
    <g class="due"><text x="555" y="468" text-anchor="middle" font-size="50" font-weight="800" fill="#0f172a" font-family="Inter,system-ui,sans-serif">${amount}</text></g>
    <g class="paid"><rect x="462" y="394" width="186" height="112" rx="12" fill="#10b981"/><text x="555" y="468" text-anchor="middle" font-size="48" font-weight="800" fill="#fff" font-family="Inter,system-ui,sans-serif">Paid ✓</text></g>
    ${[0, 1, 2].map((r) => [0, 1, 2].map((c) => `<rect x="${474 + c * 60}" y="${526 + r * 36}" width="42" height="24" rx="7" fill="#475569"/>`).join("")).join("")}</g>
  <g class="card"><rect x="560" y="440" width="270" height="170" rx="18" fill="url(#kc)" stroke="#e0f2fe" stroke-width="3"/><rect x="590" y="490" width="46" height="36" rx="7" fill="#fde68a"/><rect x="590" y="556" width="150" height="12" rx="6" fill="#e0f2fe" opacity=".8"/><rect x="590" y="578" width="90" height="12" rx="6" fill="#e0f2fe" opacity=".5"/></g>
</svg>`;

/** The scene steps. Their times are seconds of the finished film, whatever its `speed`. */
module.exports = ({ page, stage, speed, base }) => {
  const film = (seconds) => wait(seconds * speed * 1000);
  const words = async (s) => {
    await page.evaluate(
      async ([tag, say]) => {
        const el = document.querySelector("#scene .words");
        if (el.classList.contains("on")) {
          el.classList.remove("on");
          await new Promise((r) => setTimeout(r, 260));
        }
        el.innerHTML =
          (tag ? "<div class='tag'>" + tag + "</div>" : "") +
          "<div class='say'>" +
          say +
          "</div>";
        requestAnimationFrame(() =>
          requestAnimationFrame(() => el.classList.add("on")),
        );
      },
      [s.tag || "", s.say],
    );
  };
  const show = async (html) => {
    await page.evaluate(async (html) => {
      const scene = document.getElementById("scene");
      const old = scene.querySelector(".stage");
      const next = document.createElement("div");
      next.className = "stage";
      next.innerHTML = html;
      scene.prepend(next);
      const video = next.querySelector("video");
      if (video)
        await new Promise((resolve, reject) => {
          video.onloadeddata = resolve;
          video.onerror = () =>
            reject(new Error("clip did not load: " + video.src));
          video.load();
        });
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          next.classList.add("on");
          old?.classList.remove("on");
        }),
      );
      if (old) setTimeout(() => old.remove(), 1500);
    }, html);
  };
  return {
    /** Opens the backdrop. */
    scene: async () => {
      await page.evaluate(
        ([css, speed]) => {
          const cursor = document.getElementById("demo-cursor");
          if (cursor) cursor.style.display = "none";
          const style = document.createElement("style");
          style.textContent = css;
          document.head.appendChild(style);
          const el = document.createElement("div");
          el.id = "scene";
          el.innerHTML = "<div class='words'></div>";
          el.style.setProperty("--t", 0.35 * speed + "s");
          el.style.setProperty("--pan", 0.6 * speed + "s");
          el.style.setProperty("--k", speed);
          document.body.appendChild(el);
        },
        [CSS, speed],
      );
      await wait(400);
    },
    /** Words on the left: `say` (white, <b>blue</b> on its own line) and a small `tag` above. */
    words: async (s) => {
      await words(s);
      if (s.seconds) await film(s.seconds);
    },
    /** The drawing: a card pays `amount` at a coffee kiosk. */
    kiosk: async (s) => {
      await show(kiosk(s.amount));
      stage.ev.clicks.push(stage.now() + 1.8 * speed);
      await film(s.seconds ?? 4);
    },
    /**
     * Plays a phone recording in the frame. `view` lists [second, top, scale]:
     * from that second on, `top` (0 to 1, down the phone's screen) sits at the
     * top of the picture, enlarged by `scale` and moved right by a fourth number
     * in pixels. `taps` lists [second, x, y] (x and y from 0 to 1): a dot shows
     * where the phone was really tapped, since a recording does not, and the
     * sound track gets a soft click. `cues` changes the words: [second, say].
     */
    phoneClip: async (s) => {
      const src = base + "/marketing/search-demo/" + s.file;
      const place = ([, top, scale = 1, x = 0]) =>
        `translate(${x}px, calc(${s.margin ?? 0}px - ${top} * ${scale} * 100%)) scale(${scale})`;
      const view = s.view || [[0, 0]];
      await show(
        `<div class="phone ${s.android ? "android" : ""}" style="transform:${place(view[0])}"><video muted playsinline preload="auto" src="${src}"></video></div>`,
      );
      if (s.say) await words(s);
      const seconds = await page.evaluate(async (rate) => {
        const v = document.querySelector("#scene .stage video");
        v.playbackRate = rate;
        await v.play();
        return v.duration;
      }, 1 / speed);
      const t0 = stage.now();
      const taps = (s.taps || []).map(async ([t, x, y]) => {
        stage.ev.clicks.push(t0 + t * speed);
        if (x === undefined) return; // the recording already shows the finger
        await film(Math.max(0, t - 0.2));
        await page.evaluate(
          ([x, y]) => {
            const video = document.querySelector("#scene .stage.on video");
            if (!video) return;
            const dot = document.createElement("i");
            dot.className = "dot";
            dot.style.left = video.offsetLeft + x * video.offsetWidth + "px";
            dot.style.top = video.offsetTop + y * video.offsetHeight + "px";
            video.parentElement.appendChild(dot);
            dot.onanimationend = () => dot.remove();
          },
          [x, y],
        );
      });
      const later = view.slice(1).map(async (v) => {
        await film(v[0]);
        await page.evaluate((t) => {
          document.querySelector("#scene .stage .phone").style.transform = t;
        }, place(v));
      });
      const cues = (s.cues || []).map(async ([t, say]) => {
        await film(t);
        await words({ say, tag: s.tag });
      });
      await Promise.all([
        ...cues,
        film(seconds + (s.hold ?? 0)),
        ...later,
        ...taps,
      ]);
    },
    /** Blurs the scene as the end card comes in over it. Does nothing without a scene. */
    sceneEnd: async () => {
      await page.evaluate(() => {
        const el = document.getElementById("scene");
        if (el) {
          el.style.transition = "filter 1s";
          el.style.filter = "blur(26px)";
        }
      });
    },
  };
};
