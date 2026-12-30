"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PHONE_DISPLAY, PHONE_HREF } from "@/lib/company";

/*
 * Scroll-driven film: an AI-generated tour of a sample commercial building.
 * Scrolling scrubs through AVIF frame sequences drawn on a canvas. Only frames
 * near the current position are decoded, so phones don't run out of memory.
 * Reduced-motion and no-JS visitors get a static list of the same stops.
 */

const SEGS = [
  { id: "c1", n: 52 }, // aerial down to the storefront
  { id: "c2", n: 64 }, // through the doors into the office
  { id: "c3", n: 48 }, // break room sink
  { id: "c4", n: 48 }, // electrical room
  { id: "c5", n: 64 }, // roof technician, pull back to aerial
];
const WIPE_AFTER = [false, true, true, true, false];
const WIPE_UNITS = 9;
const FILM_SHARE = 0.97; // share of the scroll used to play the film
const SHRINK_FROM = 0.83; // when the film starts shrinking into the closing card
const SHRINK_TO = 0.97;

type SegItem = { kind: "seg"; seg: number; start: number; len: number; first: number };
type WipeItem = { kind: "wipe"; from: number; to: number; start: number; len: number };

const ITEMS: (SegItem | WipeItem)[] = [];
let units = 0;
let firstFrame = 0;
SEGS.forEach((s, i) => {
  ITEMS.push({ kind: "seg", seg: i, start: units, len: s.n - 1, first: firstFrame });
  units += s.n - 1;
  firstFrame += s.n;
  if (i < SEGS.length - 1) {
    if (WIPE_AFTER[i]) {
      ITEMS.push({ kind: "wipe", from: i, to: i + 1, start: units, len: WIPE_UNITS });
      units += WIPE_UNITS;
    } else {
      units += 1; // step straight from the last frame to the next clip's first frame
    }
  }
});
const TOTAL_UNITS = units;
const TOTAL_FRAMES = firstFrame;
const FRAME_SEG: number[] = SEGS.flatMap((sg, i) => new Array(sg.n).fill(i));
const segItem = (i: number) => ITEMS.find((it) => it.kind === "seg" && it.seg === i) as SegItem;
const segU = (i: number, f: number) => segItem(i).start + f * segItem(i).len;

const STOPS = [
  {
    key: "Exterior",
    eyebrow: "Exterior and parking",
    head: ["First impressions,", "kept up."],
    body: "Lot lighting, fences and gates repaired before tenants notice.",
    trade: "Fencing",
    count: 1,
    range: [segU(0, 0.1), segU(0, 0.62)],
    side: "left",
  },
  {
    key: "Entry",
    eyebrow: "Storefront and entry",
    head: ["Doors that", "close right."],
    body: "Closers, locks, hardware and glass doors, plus the punch-list items in between.",
    trade: "General repairs",
    count: 2,
    range: [segU(0, 0.7), segU(1, 0.3)],
    side: "right",
  },
  {
    key: "Suite",
    eyebrow: "Office suites",
    head: ["Suites ready", "for move-in."],
    body: "Flooring, paint and drywall for tenant turns and refreshes.",
    trade: "Flooring, painting, drywall",
    count: 5,
    range: [segU(1, 0.42), segU(1, 1) + WIPE_UNITS / 2],
    side: "left",
  },
  {
    key: "Plumbing",
    eyebrow: "Break rooms and restrooms",
    head: ["Leaks fixed", "at the source."],
    body: "Drains, supply lines, fixtures and water heaters.",
    trade: "Plumbing",
    count: 6,
    range: [segU(2, 0) - WIPE_UNITS / 2, segU(2, 1) + WIPE_UNITS / 2],
    side: "right",
  },
  {
    key: "Electrical",
    eyebrow: "Electrical room",
    head: ["Power you", "don't think about."],
    body: "Panels, breakers, new circuits and troubleshooting.",
    trade: "Electrical",
    count: 7,
    range: [segU(3, 0) - WIPE_UNITS / 2, segU(3, 1) + WIPE_UNITS / 2],
    side: "left",
  },
  {
    key: "Roof",
    eyebrow: "Roof",
    head: ["Heating and cooling,", "kept running."],
    body: "Rooftop unit repairs, replacements and preventive maintenance.",
    trade: "HVAC",
    count: 8,
    range: [segU(4, 0) - WIPE_UNITS / 2, segU(4, 0.5)],
    side: "right",
  },
] as const;

// Minimap markers on the building drawing (viewBox 640 x 280)
const MARKS = [
  [540, 168],
  [355, 200],
  [235, 100],
  [72, 222],
  [152, 191],
  [115, 42],
];

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
const pad = (n: number) => String(n).padStart(3, "0");

function frameUrls(set: "d" | "m") {
  const out: string[] = [];
  SEGS.forEach((s) => {
    for (let i = 1; i <= s.n; i++) out.push(`/film/${set}/${s.id}/${pad(i)}.avif`);
  });
  return out;
}

type Loc = { a: number; b: number; mix: number; wipe: null | { inc: number; t: number } };

function locate(u: number): Loc {
  for (let j = 0; j < ITEMS.length; j++) {
    const it = ITEMS[j];
    if (u < it.start) {
      // one-unit step between two clips that join seamlessly
      const prev = ITEMS[j - 1] as SegItem;
      const a = prev.first + prev.len;
      return { a, b: a + 1, mix: clamp(u - (prev.start + prev.len)), wipe: null };
    }
    if (u <= it.start + it.len || j === ITEMS.length - 1) {
      if (it.kind === "seg") {
        const local = clamp(u - it.start, 0, it.len);
        const a = it.first + Math.floor(local);
        return { a, b: Math.min(a + 1, it.first + it.len), mix: local - Math.floor(local), wipe: null };
      }
      const from = segItem(it.from);
      const a = from.first + from.len;
      return { a, b: a, mix: 0, wipe: { inc: segItem(it.to).first, t: smooth(clamp((u - it.start) / it.len)) } };
    }
  }
  return { a: 0, b: 0, mix: 0, wipe: null };
}

function Building({ active, passed }: { active: number; passed: number }) {
  return (
    <svg viewBox="0 0 640 280" className="x-film-map-svg" aria-hidden="true">
      <g className="x-film-map-ink">
        <line x1="0" y1="240" x2="640" y2="240" pathLength={1} />
        <rect x="40" y="60" width="380" height="180" pathLength={1} />
        <rect x="34" y="54" width="392" height="6" pathLength={1} />
        <rect x="80" y="30" width="70" height="24" pathLength={1} />
        <rect x="200" y="38" width="44" height="16" pathLength={1} />
        <line x1="40" y1="148" x2="420" y2="148" pathLength={1} />
        <line x1="170" y1="60" x2="170" y2="148" pathLength={1} />
        <line x1="300" y1="60" x2="300" y2="148" pathLength={1} />
        <line x1="120" y1="148" x2="120" y2="240" pathLength={1} />
        <line x1="200" y1="148" x2="200" y2="240" pathLength={1} />
        <rect x="300" y="166" width="110" height="74" pathLength={1} />
        <line x1="540" y1="240" x2="540" y2="128" pathLength={1} />
        <line x1="540" y1="128" x2="564" y2="128" pathLength={1} />
        <path d="M590 240v-36M612 240v-36M634 240v-36M584 214h56" pathLength={1} />
      </g>
      {MARKS.map(([x, y], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={i === active ? 15 : 10}
          className={i === active ? "is-active" : i < passed ? "is-passed" : ""}
        />
      ))}
    </svg>
  );
}

export default function ScrollFilm() {
  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const capRefs = useRef<(HTMLDivElement | null)[]>([]);
  const mapRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const skipRef = useRef<HTMLAnchorElement>(null);
  const [stop, setStop] = useState(-1);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const root = rootRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setReady(true);

    const phone = window.matchMedia("(max-width: 760px)").matches;
    const urls = frameUrls(phone ? "m" : "d");
    const srcW = phone ? 864 : 1920;
    const srcH = 1080;
    const blobs: (Blob | null)[] = new Array(TOTAL_FRAMES).fill(null);
    const bitmaps = new Map<number, ImageBitmap>();
    const pending = new Set<number>();
    let fallback: HTMLImageElement[] | null = null;
    let lastDrawn: CanvasImageSource | null = null;
    let uTarget = 0;
    let uNow = 0;
    let raf = 0;
    let alive = true;
    let lastStop = -2;
    let cw = 0;
    let ch = 0;

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, phone ? 3 : 2);
      cw = Math.round(canvas.clientWidth * dpr);
      ch = Math.round(canvas.clientHeight * dpr);
      canvas.width = cw;
      canvas.height = ch;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      kick();
    };

    const cover = (img: CanvasImageSource) => {
      const any = img as { width?: number; height?: number; naturalWidth?: number; naturalHeight?: number };
      const w = any.naturalWidth || any.width || srcW;
      const h = any.naturalHeight || any.height || srcH;
      const s = Math.max(cw / w, ch / h);
      const dw = w * s;
      const dh = h * s;
      ctx.drawImage(img, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
    };

    // Closest decoded frame, preferring the same clip so a room is never shown under another room's caption
    const nearest = (i: number): CanvasImageSource | null => {
      if (bitmaps.has(i)) return bitmaps.get(i)!;
      const sg = FRAME_SEG[i];
      let other: ImageBitmap | null = null;
      for (let d = 1; d < 20; d++) {
        for (const k of [i - d, i + d]) {
          const bm = bitmaps.get(k);
          if (!bm) continue;
          if (FRAME_SEG[k] === sg) return bm;
          if (!other) other = bm;
        }
      }
      return other;
    };

    const ensure = (center: number) => {
      for (let i = center - (phone ? 6 : 8); i <= center + (phone ? 8 : 12); i++) {
        if (i < 0 || i >= TOTAL_FRAMES) continue;
        const b = blobs[i];
        if (!b || bitmaps.has(i) || pending.has(i)) continue;
        pending.add(i);
        createImageBitmap(b)
          .then((bm) => {
            pending.delete(i);
            if (!alive) return bm.close();
            bitmaps.set(i, bm);
            kick();
          })
          .catch(() => {
            pending.delete(i);
            if (i === 0) useFallback();
          });
      }
      bitmaps.forEach((bm, k) => {
        if (Math.abs(k - center) > (phone ? 12 : 16) && bm !== lastDrawn) {
          bm.close();
          bitmaps.delete(k);
        }
      });
    };

    const useFallback = () => {
      if (fallback) return;
      fallback = STOPS.map((_, i) => {
        const im = new Image();
        im.src = `/film/stop${i + 1}.jpg`;
        im.onload = kick;
        return im;
      });
    };

    const progress = () => {
      const r = root.getBoundingClientRect();
      const range = root.offsetHeight - window.innerHeight;
      return range > 0 ? clamp(-r.top / range) : 0;
    };

    const draw = () => {
      raf = 0;
      if (!alive) return;
      const p = progress();
      uTarget = clamp(p / FILM_SHARE) * TOTAL_UNITS;
      uNow += (uTarget - uNow) * 0.2;
      if (Math.abs(uTarget - uNow) < 0.01) uNow = uTarget;
      let loc = locate(uNow);
      // Once scrolling stops, show one whole frame. Blending two frames of a moving camera looks blurry when held.
      if (uNow === uTarget && !loc.wipe && loc.mix > 0) {
        loc = loc.mix >= 0.5 && bitmaps.has(loc.b) ? { ...loc, a: loc.b, mix: 0 } : { ...loc, mix: 0 };
      }

      // Stops, captions, HUD
      const pEnd = clamp((p - SHRINK_FROM) / (SHRINK_TO - SHRINK_FROM));
      const capGate = 1 - clamp(pEnd * 3);
      let active = -1;
      let reached = 0;
      STOPS.forEach((s, i) => {
        const [a, b] = s.range;
        if (uNow >= a) reached = i + 1;
        const fade = Math.min(clamp((uNow - a) / 4), clamp((b - uNow) / 4)) * capGate;
        if (fade > 0.5) active = i;
        const el = capRefs.current[i];
        if (el) {
          el.style.opacity = String(fade);
          el.style.transform = `translateY(${(1 - fade) * 18}px)`;
          el.style.visibility = fade > 0.01 ? "visible" : "hidden";
        }
      });
      const shownStop = pEnd > 0.3 ? STOPS.length - 1 : active >= 0 ? active : reached - 1;
      if (shownStop !== lastStop) {
        lastStop = shownStop;
        setStop(shownStop);
      }

      const intro = 1 - clamp(p / 0.035);
      if (introRef.current) {
        introRef.current.style.opacity = String(intro);
        introRef.current.style.visibility = intro > 0.01 ? "visible" : "hidden";
      }
      const k = smooth(clamp((p - SHRINK_FROM) / (SHRINK_TO - SHRINK_FROM)));
      if (hudRef.current) hudRef.current.style.opacity = String(1 - intro);
      if (barRef.current) barRef.current.style.transform = `scaleX(${clamp(uNow / TOTAL_UNITS)})`;
      if (mapRef.current) mapRef.current.style.setProperty("--draw", String(clamp(p / 0.12)));
      if (skipRef.current) {
        skipRef.current.style.opacity = String(1 - clamp(k * 3));
        skipRef.current.style.visibility = k < 0.33 ? "visible" : "hidden";
      }
      if (endRef.current) {
        const e = clamp((k - 0.45) / 0.55);
        endRef.current.style.opacity = String(e);
        endRef.current.style.visibility = e > 0.01 ? "visible" : "hidden";
      }
      if (frameRef.current && !phone) {
        const W = root.clientWidth;
        const s = 1 - 0.44 * k;
        frameRef.current.style.transform = `translateX(${0.16 * W * k}px) scale(${s})`;
        frameRef.current.style.borderRadius = `${(10 * k) / s}px`;
        frameRef.current.style.setProperty("--shade", String(1 - k));
      }

      // Film
      if (fallback) {
        const im = fallback[Math.max(0, shownStop)];
        if (im && im.complete) {
          cover(im);
          lastDrawn = im;
          canvas.classList.add("is-on");
        }
      } else {
        curFrame = loc.a;
        ensure(loc.a);
        const A = nearest(loc.a) || lastDrawn;
        let drewA = false;
        if (A) {
          try {
            ctx.globalAlpha = 1;
            cover(A);
            lastDrawn = A;
            drewA = true;
          } catch {
            lastDrawn = null;
          }
        }
        if (A && drewA) {
          if (loc.wipe) {
            const inc = nearest(loc.wipe.inc);
            ensure(loc.wipe.inc);
            if (inc) {
              const y = ch * (1 - loc.wipe.t);
              ctx.save();
              ctx.beginPath();
              ctx.rect(0, y, cw, ch - y);
              ctx.clip();
              cover(inc);
              ctx.restore();
              ctx.fillStyle = "#d4a556";
              ctx.fillRect(0, y - 2, cw, 3);
            }
          } else if (loc.mix > 0.02 && bitmaps.has(loc.b)) {
            ctx.globalAlpha = loc.mix;
            cover(bitmaps.get(loc.b)!);
            ctx.globalAlpha = 1;
          }
          canvas.classList.add("is-on");
        }
      }
      if (uNow !== uTarget) kick();
    };

    function kick() {
      if (!raf) raf = requestAnimationFrame(draw);
    }

    let curFrame = 0;
    const requested = new Uint8Array(TOTAL_FRAMES);
    // Fetch order: frames right around the scroll position, then a quick spread across every room
    // (every 6th frame), then everything else. Fast scrolling then always has a nearby frame of the right room.
    const pickNext = () => {
      for (let i = Math.max(0, curFrame - 2); i < Math.min(TOTAL_FRAMES, curFrame + 14); i++) if (!requested[i]) return i;
      for (let i = 0; i < TOTAL_FRAMES; i += 6) if (!requested[i]) return i;
      for (let i = curFrame; i < TOTAL_FRAMES; i++) if (!requested[i]) return i;
      for (let i = 0; i < TOTAL_FRAMES; i++) if (!requested[i]) return i;
      return -1;
    };
    const load = async () => {
      const worker = async () => {
        while (alive) {
          const i = pickNext();
          if (i < 0) return;
          requested[i] = 1;
          try {
            const r = await fetch(urls[i]);
            if (!r.ok) throw new Error(String(r.status));
            blobs[i] = await r.blob();
            if (Math.abs(i - curFrame) < 20) kick();
          } catch {
            if (i === 0) useFallback();
          }
        }
      };
      await Promise.all(Array.from({ length: 6 }, worker));
    };

    const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    const lowData = !!conn && (conn.saveData === true || /2g$/.test(conn.effectiveType || ""));
    const start = () => {
      size();
      if (lowData) useFallback();
      else load();
    };
    let started = false;
    const begin = () => {
      if (started) return;
      started = true;
      start();
    };
    const early = window.setTimeout(begin, 2500);
    if (document.readyState === "complete") begin();
    else window.addEventListener("load", begin, { once: true });

    const onScroll = () => kick();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", size);
    return () => {
      alive = false;
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", size);
      window.removeEventListener("load", begin);
      window.clearTimeout(early);
      if (raf) cancelAnimationFrame(raf);
      bitmaps.forEach((bm) => bm.close());
    };
  }, []);

  const cur = stop >= 0 ? STOPS[stop] : null;

  return (
    <section ref={rootRef} className={`x-film${ready ? " is-ready" : ""}`} aria-label="A tour of the systems RBF maintains">
      <div className="x-film-stage">
        <div ref={frameRef} className="x-film-frame">
          <picture>
            <source media="(max-width: 760px)" srcSet="/film/poster-m.avif" type="image/avif" />
            <source media="(max-width: 760px)" srcSet="/film/poster-m.jpg" />
            <source srcSet="/film/poster.avif" type="image/avif" />
            <img src="/film/poster.jpg" alt="" className="x-film-poster" fetchPriority="high" />
          </picture>
          <canvas ref={canvasRef} className="x-film-canvas" aria-hidden="true" />
          <div className="x-film-shade" aria-hidden="true" />
        </div>

        <div className="x-film-panel">
          <div ref={introRef} className="x-film-intro">
            <p className="x-kicker">One call. Every trade.</p>
            <h1>
              <span>Commercial maintenance and repairs</span> <span className="x-accent">across Illinois</span>
            </h1>
            <p className="x-film-lead">
              Electrical, plumbing, HVAC and interior work for property and facility managers. One request, one team,
              photos at closeout.
            </p>
            <div className="x-actions x-actions--center">
              <Link href="/request-service" className="x-btn x-btn--brass">
                Submit a work order
              </Link>
              <a href={PHONE_HREF} className="x-btn x-btn--outline-light">
                Call {PHONE_DISPLAY}
              </a>
            </div>
            <p className="x-film-scroll" aria-hidden="true">
              Scroll to tour the building
            </p>
          </div>

          {STOPS.map((s, i) => (
            <div
              key={s.key}
              ref={(el) => {
                capRefs.current[i] = el;
              }}
              className={`x-film-cap x-film-cap--${s.side}`}
            >
              <p className="x-film-eyebrow">
                {String(i + 1).padStart(2, "0")} · {s.eyebrow}
              </p>
              <h2>
                {s.head[0]} <span className="x-accent">{s.head[1]}</span>
              </h2>
              <p>{s.body}</p>
              <span className="x-film-num" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
            </div>
          ))}

          <div ref={endRef} className="x-film-end">
            <p className="x-film-eyebrow">8 of 8 trades covered</p>
            <h2>
              Every system, <span className="x-accent">one team.</span>
            </h2>
            <p>
              One request covers the whole building. We schedule it, do the work and send a closeout report with photos.
            </p>
            <div className="x-actions">
              <Link href="/request-service" className="x-btn x-btn--brass">
                Submit a work order
              </Link>
              <a href={PHONE_HREF} className="x-btn x-btn--outline-light">
                Call {PHONE_DISPLAY}
              </a>
            </div>
          </div>
        </div>

        <div ref={hudRef} className="x-film-hud" aria-hidden="true">
          <div className="x-film-count">
            <span className="x-film-hud-label">Trades covered</span>
            <strong>{cur ? cur.count : 0} of 8</strong>
            <span className="x-film-trade">{cur ? cur.trade : "Scroll to begin"}</span>
          </div>
          <ol className="x-film-dots">
            {STOPS.map((s, i) => (
              <li key={s.key} className={i === stop ? "is-active" : i < stop ? "is-passed" : ""}>
                <i />
                <span>{s.key}</span>
              </li>
            ))}
          </ol>
          <div ref={mapRef} className="x-film-map">
            <Building active={stop} passed={stop} />
            <span className="x-film-bar">
              <span ref={barRef} />
            </span>
            <span className="x-film-note">Illustrative footage</span>
          </div>
        </div>

        <a ref={skipRef} href="#about" className="x-film-skip">
          Skip the tour
        </a>
      </div>

      <div className="x-film-static">
        <div className="x-wrap">
          <p className="x-film-static-title">Every system in your building, one team.</p>
          <ol>
            {STOPS.map((s, i) => (
              <li key={s.key}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/film/stop${i + 1}.jpg`} alt="" loading="lazy" width={960} height={540} />
                <div>
                  <p className="x-film-eyebrow">
                    {String(i + 1).padStart(2, "0")} · {s.eyebrow}
                  </p>
                  <h3>
                    {s.head[0]} {s.head[1]}
                  </h3>
                  <p>{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
