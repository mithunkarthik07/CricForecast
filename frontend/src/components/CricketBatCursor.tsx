import { useEffect, useRef } from "react";

const INTERACTIVE_SELECTOR =
  'a, button, select, summary, [role="button"], input[type="submit"], input[type="button"], input[type="checkbox"], input[type="radio"]';

// Hotspot sits right at the top-left toe of the angled bat blade inside the 44x44 box.
const HOTSPOT_X = 9;
const HOTSPOT_Y = 7;

export function CricketBatCursor() {
  const batWrapRef = useRef<HTMLDivElement | null>(null);
  const batSvgRef = useRef<SVGSVGElement | null>(null);
  const fxLayerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      return;
    }

    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const batWrap = batWrapRef.current;
    const batSvg = batSvgRef.current;
    const fxLayer = fxLayerRef.current;
    if (!batWrap || !batSvg || !fxLayer) {
      return;
    }

    if (finePointer) {
      document.documentElement.classList.add("has-bat-cursor");
    }

    let rafId = 0;
    let pointerX = -100;
    let pointerY = -100;
    let isVisible = false;
    let touchHideTimer: number | null = null;
    let activeSwing: Animation | null = null;

    const flushPosition = () => {
      rafId = 0;
      batWrap.style.transform = `translate3d(${pointerX - HOTSPOT_X}px, ${pointerY - HOTSPOT_Y}px, 0)`;
    };

    const schedulePosition = (x: number, y: number) => {
      pointerX = x;
      pointerY = y;
      if (!rafId) {
        rafId = window.requestAnimationFrame(flushPosition);
      }
    };

    const triggerHitBurst = (x: number, y: number) => {
      const burst = document.createElement("div");
      burst.className = "bat-hit-burst";
      burst.style.left = `${x}px`;
      burst.style.top = `${y}px`;
      burst.innerHTML = `
        <svg class="bat-swoosh-svg" viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
          <path d="M46 14 C 28 16, 16 28, 12 46" fill="none" stroke="#FF6500" stroke-width="3.5" stroke-linecap="round" />
          <path d="M50 24 C 36 26, 26 36, 22 50" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity="0.85" />
        </svg>
        <span class="bat-hit-ring"></span>
        <span class="bat-spark bat-spark-1"></span>
        <span class="bat-spark bat-spark-2"></span>
        <span class="bat-spark bat-spark-3"></span>
        <span class="bat-spark bat-spark-4"></span>
      `;
      fxLayer.appendChild(burst);
      window.setTimeout(() => {
        burst.remove();
      }, 420);
    };

    const triggerSwing = () => {
      if (typeof batSvg.animate === "function") {
        activeSwing?.cancel();
        activeSwing = batSvg.animate(
          [
            {
              transform: "perspective(120px) rotateZ(0deg) rotateY(0deg) scale(1)",
              offset: 0,
            },
            {
              transform: "perspective(120px) rotateZ(20deg) rotateY(-18deg) scale(1.04)",
              offset: 0.16,
            },
            {
              transform:
                "perspective(120px) rotateZ(-52deg) rotateY(34deg) translate(-2px, -1px) scale(0.98)",
              offset: 0.44,
            },
            {
              transform: "perspective(120px) rotateZ(-20deg) rotateY(14deg) scale(1.02)",
              offset: 0.72,
            },
            {
              transform: "perspective(120px) rotateZ(0deg) rotateY(0deg) scale(1)",
              offset: 1,
            },
          ],
          {
            duration: 360,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          }
        );
      } else {
        batSvg.classList.remove("is-swinging");
        void batSvg.getBoundingClientRect();
        batSvg.classList.add("is-swinging");
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") {
        return;
      }
      if (!isVisible) {
        isVisible = true;
        batWrap.classList.add("is-visible");
      }
      schedulePosition(e.clientX, e.clientY);
    };

    const handlePointerOver = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") {
        return;
      }
      const target = e.target as Element | null;
      const isInteractive = Boolean(target?.closest?.(INTERACTIVE_SELECTOR));
      batWrap.classList.toggle("is-hovering", isInteractive);
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType === "touch") {
        if (touchHideTimer) {
          window.clearTimeout(touchHideTimer);
        }
        pointerX = e.clientX;
        pointerY = e.clientY;
        batWrap.style.transform = `translate3d(${pointerX - HOTSPOT_X}px, ${pointerY - HOTSPOT_Y}px, 0)`;
        batWrap.classList.add("is-visible");
        triggerSwing();
        triggerHitBurst(e.clientX, e.clientY);
        touchHideTimer = window.setTimeout(() => {
          batWrap.classList.remove("is-visible");
        }, 420);
        return;
      }

      if (!isVisible) {
        isVisible = true;
        batWrap.classList.add("is-visible");
      }
      schedulePosition(e.clientX, e.clientY);
      triggerSwing();
      triggerHitBurst(e.clientX, e.clientY);
    };

    const handlePointerLeave = () => {
      isVisible = false;
      batWrap.classList.remove("is-visible");
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerover", handlePointerOver, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    document.addEventListener("mouseleave", handlePointerLeave);

    return () => {
      document.documentElement.classList.remove("has-bat-cursor");
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerover", handlePointerOver);
      window.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("mouseleave", handlePointerLeave);
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
      if (touchHideTimer) {
        window.clearTimeout(touchHideTimer);
      }
      activeSwing?.cancel();
    };
  }, []);

  return (
    <>
      <div ref={fxLayerRef} className="bat-fx-layer" aria-hidden="true" />
      <div ref={batWrapRef} className="bat-cursor-wrap" aria-hidden="true">
        <svg
          ref={batSvgRef}
          className="bat-cursor-svg"
          viewBox="0 0 48 48"
          width="44"
          height="44"
          fill="none"
          aria-hidden="true"
        >
          <g transform="translate(24 24) rotate(-42) translate(-24 -24)">
            {/* Blade toe & willow body */}
            <path
              d="M19.2 4.5 C19.2 3.1 28.8 3.1 28.8 4.5 L29.4 26.8 C29.4 29.2 26.6 30.8 25.5 31.3 L22.5 31.3 C21.4 30.8 18.6 29.2 18.6 26.8 Z"
              fill="#F2D1A0"
              stroke="#111111"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {/* Highlighted bevel + center spine ridge */}
            <path d="M24 5.2 L24 30.2" stroke="#D9A86C" strokeWidth="1.3" strokeLinecap="round" />
            <path
              d="M20.6 7.5 L20.6 26.5"
              stroke="#FFF3DE"
              strokeWidth="1"
              strokeLinecap="round"
              opacity="0.7"
            />
            {/* CricForecast orange sweet-spot chevron stripe */}
            <path
              d="M19.8 18.2 L24 15.6 L28.2 18.2 L28.2 20.8 L24 18.2 L19.8 20.8 Z"
              fill="#FF6500"
            />
            {/* Subtle wood grain lines */}
            <path d="M26.6 7.2 L26.6 25.5" stroke="#C89254" strokeWidth="0.75" opacity="0.55" />
            {/* Handle binding / splice */}
            <rect x="22.1" y="30.6" width="3.8" height="2.6" rx="0.8" fill="#191919" />
            {/* Cricket bat grip wrapped in charcoal + orange bands */}
            <rect
              x="21.9"
              y="33"
              width="4.2"
              height="11.2"
              rx="1.8"
              fill="#191919"
              stroke="#111111"
              strokeWidth="1"
            />
            <rect x="22" y="35" width="4" height="1.5" fill="#FF6500" />
            <rect x="22" y="38.2" width="4" height="1.5" fill="#FF6500" />
            <rect x="22" y="41.4" width="4" height="1.2" fill="#FF6500" />
            {/* Grip end cap */}
            <circle cx="24" cy="44.3" r="1.4" fill="#FF6500" stroke="#111111" strokeWidth="0.75" />
          </g>
        </svg>
      </div>
    </>
  );
}
