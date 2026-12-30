"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export type Service = {
  name: string;
  trade: string;
  img: string;
  pos: string;
  text: string;
  link: string;
};

/*
 * Services as a 3D carousel that turns as you scroll (desktop, motion allowed).
 * Without JS, on phones and with reduced motion it is a plain swipeable row.
 */
export default function ServicesCarousel({ items }: { items: Service[] }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const barRef = useRef<HTMLSpanElement>(null);
  const [on, setOn] = useState(false);
  const [active, setActive] = useState(0);
  const n = items.length;

  useEffect(() => {
    const wide = window.matchMedia(
      "(min-width: 761px) and (min-height: 560px)",
    );
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const check = () => setOn(wide.matches && !calm.matches);
    check();
    wide.addEventListener("change", check);
    calm.addEventListener("change", check);
    return () => {
      wide.removeEventListener("change", check);
      calm.removeEventListener("change", check);
    };
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!on || !root) {
      cardRefs.current.forEach((el) => el && (el.style.cssText = ""));
      return;
    }
    let target = 0;
    let now = 0;
    let raf = 0;
    let last = -1;

    const progress = () => {
      const r = root.getBoundingClientRect();
      const range = root.offsetHeight - window.innerHeight;
      return range > 0 ? Math.min(1, Math.max(0, -r.top / range)) : 0;
    };

    const draw = () => {
      raf = 0;
      target = progress() * (n - 1);
      now += (target - now) * 0.14;
      if (Math.abs(target - now) < 0.002) now = target;
      cardRefs.current.forEach((el, i) => {
        if (!el) return;
        const o = i - now;
        const a = Math.abs(o);
        const x =
          Math.sign(o) * (Math.min(a, 1) * 74 + Math.max(0, a - 1) * 36);
        const ry = -Math.max(-1, Math.min(1, o)) * 52;
        const z = -Math.min(a, 3) * 150;
        el.style.transform = `translate(-50%, -50%) translateX(${x}%) translateZ(${z}px) rotateY(${ry}deg)`;
        el.style.opacity = String(Math.max(0, Math.min(1, 3 - a)));
        el.style.zIndex = String(100 - Math.round(a * 10));
        el.style.setProperty("--side", String(Math.min(1, a)));
      });
      if (barRef.current)
        barRef.current.style.transform = `scaleX(${(now + 1) / n})`;
      const idx = Math.round(target);
      if (idx !== last) {
        last = idx;
        setActive(idx);
      }
      if (now !== target) kick();
    };
    function kick() {
      if (!raf) raf = requestAnimationFrame(draw);
    }
    now = target = progress() * (n - 1);
    draw();
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    return () => {
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", kick);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [on, n]);

  // Scroll the page to the point where card i faces front
  const go = (i: number) => {
    const root = rootRef.current;
    if (!root) return;
    const k = Math.max(0, Math.min(n - 1, i));
    const range = root.offsetHeight - window.innerHeight;
    const top =
      root.getBoundingClientRect().top + window.scrollY + (range * k) / (n - 1);
    window.scrollTo({ top, behavior: "smooth" });
  };

  // Index of the card facing front, read from the scroll position
  const here = () => {
    const root = rootRef.current;
    if (!root) return active;
    const range = root.offsetHeight - window.innerHeight;
    const p =
      range > 0
        ? Math.min(1, Math.max(0, -root.getBoundingClientRect().top / range))
        : 0;
    return Math.round(p * (n - 1));
  };
  const step = (d: number) => go(here() + d);

  const onKey = (e: React.KeyboardEvent) => {
    if (!on) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      step(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      step(-1);
    }
  };

  return (
    <div
      ref={rootRef}
      className={`x-svc${on ? " is-3d" : ""}`}
      style={{ ["--n" as string]: n }}
      onKeyDown={onKey}
    >
      <div className="x-svc-stage">
        <div className="x-wrap x-center x-svc-head">
          <p className="x-slogan">Our services</p>
          <h2 className="x-title">
            Every trade <span className="x-accent">under one roof</span>
          </h2>
        </div>

        <div className="x-svc-viewport">
          {on && (
            <>
              <button
                type="button"
                className="x-svc-arrow x-svc-arrow--prev"
                aria-label="Previous service"
                onClick={() => step(-1)}
                disabled={active === 0}
              >
                &#8249;
              </button>
              <button
                type="button"
                className="x-svc-arrow x-svc-arrow--next"
                aria-label="Next service"
                onClick={() => step(1)}
                disabled={active === n - 1}
              >
                &#8250;
              </button>
            </>
          )}
          <div className="x-svc-track" role="list" aria-label="Services">
            {items.map((s, i) => (
              <article
                key={s.name}
                role="listitem"
                ref={(el) => {
                  cardRefs.current[i] = el;
                }}
                className={`x-svc-card${on && i === active ? " is-active" : ""}`}
                onClick={(e) => {
                  if (on && i !== active) {
                    e.preventDefault();
                    go(i);
                  }
                }}
                onFocus={() => on && i !== active && go(i)}
              >
                <div className="x-svc-img">
                  <Image
                    src={s.img}
                    alt=""
                    fill
                    sizes="(max-width: 760px) 80vw, 360px"
                    style={{ objectPosition: s.pos }}
                  />
                </div>
                <div className="x-svc-body">
                  <span className="x-svc-num" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3>{s.name}</h3>
                  <p>{s.text}</p>
                  <Link
                    href={`/request-service?trade=${encodeURIComponent(s.trade)}`}
                    className="x-svc-link"
                  >
                    {s.link}
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>

        {on && (
          <div className="x-wrap x-svc-controls">
            <span className="x-svc-count" aria-live="polite">
              {String(active + 1).padStart(2, "0")} /{" "}
              {String(n).padStart(2, "0")}
              <span className="sr-only">: {items[active]?.name}</span>
            </span>
            <span className="x-svc-bar" aria-hidden="true">
              <span ref={barRef} />
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
