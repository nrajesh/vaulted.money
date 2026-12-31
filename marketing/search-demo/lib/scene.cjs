/**
 * Full-screen scenes for the phone videos: words on the left, a phone (or the
 * kiosk drawing) on the right. The words are large because most people watch
 * these on a phone, about 330px wide.
 *
 * The phone's frame is a drawing. What it shows is a recording of the real
 * app, made on a simulator, an emulator or a real phone (see README.md).
 */
const { kiosk } = require("../../shared/kiosk.mjs");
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
