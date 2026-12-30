import { useEffect, useRef, useState } from "react";
import { VERIFIED_MATCH_REPLAY_1527691 } from "../data/mockData";

interface ParticleItem {
  bx: number;
  by: number;
  isSeam: boolean;
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  isBaseline: boolean;
  radius: number;
}

const STAGES = [
  {
    id: 0,
    num: "01",
    title: "Enter the match situation.",
    desc: "Set teams, venue, overs completed, score, wickets lost, and the two batters at the crease.",
  },
  {
    id: 1,
    num: "02",
    title: "Analyse historical patterns.",
    desc: "Past IPL innings weigh how venues play, how wickets alter acceleration, and how batters score.",
  },
  {
    id: 2,
    num: "03",
    title: "Forecast the final score.",
    desc: "Expected remaining runs combine with the current score to project a realistic first-innings total.",
  },
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export default function ParticleTransition() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressRef = useRef(0);
  const [activeStage, setActiveStage] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isJsdom =
      typeof navigator !== "undefined" && navigator.userAgent.toLowerCase().includes("jsdom");

    if (prefersReduced || isJsdom) {
      setReducedMotion(true);
      setActiveStage(2);
      progressRef.current = 1;
      return;
    }

    let scrollTriggerCleanup: (() => void) | undefined;
    let mounted = true;

    (async () => {
      try {
        const gsapMod = await import("gsap");
        const stMod = await import("gsap/ScrollTrigger");
        if (!mounted || !sectionRef.current) return;
        const gsap = gsapMod.default;
        const ScrollTrigger = stMod.ScrollTrigger;
        gsap.registerPlugin(ScrollTrigger);

        const proxy = { p: 0 };
        const tween = gsap.to(proxy, {
          p: 1,
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 75%",
            end: "bottom 35%",
            scrub: 0.6,
            onUpdate: (self) => {
              progressRef.current = self.progress;
              const stage = self.progress < 0.34 ? 0 : self.progress < 0.68 ? 1 : 2;
              setActiveStage((prev) => (prev === stage ? prev : stage));
            },
          },
        });
        scrollTriggerCleanup = () => {
          tween.scrollTrigger?.kill();
          tween.kill();
        };
      } catch {
        progressRef.current = 0.85;
      }
    })();

    return () => {
      mounted = false;
      scrollTriggerCleanup?.();
    };
  }, []);

  useEffect(() => {
    const isJsdom =
      typeof navigator !== "undefined" && navigator.userAgent.toLowerCase().includes("jsdom");
    if (isJsdom) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const mobile = typeof window !== "undefined" && window.innerWidth < 768;
    const count = mobile ? 130 : 240;
    const replay = VERIFIED_MATCH_REPLAY_1527691.points;

    let seed = 919;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const particles: ParticleItem[] = [];
    for (let i = 0; i < count; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const sx = Math.sin(phi) * Math.cos(theta);
      const sy = Math.cos(phi);
      const isSeam = Math.abs(sx * 0.45 + sy * 0.72) < 0.16;

      const tIdx = Math.floor((i / count) * (replay.length - 1));
      const frac = (i / count) * (replay.length - 1) - tIdx;
      const p0 = replay[tIdx];
      const p1 = replay[Math.min(replay.length - 1, tIdx + 1)];
      const isBaseline = i % 3 === 0;
      const val = isBaseline ? lerp(p0.baseline, p1.baseline, frac) : lerp(p0.ml, p1.ml, frac);

      const tx = -0.56 + (i / count) * 1.12;
      const ty = 0.28 - ((val - 165) / 65) * 0.55 + (rand() - 0.5) * 0.03;

      particles.push({
        bx: sx * 0.34,
        by: sy * 0.34,
        isSeam,
        sx: (rand() - 0.5) * 1.15,
        sy: (rand() - 0.5) * 0.74,
        tx,
        ty,
        isBaseline,
        radius: isSeam ? 2.1 : 1.4 + rand() * 1.2,
      });
    }

    let rafId = 0;
    let visible = true;
    const obs =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              visible = entries.some((e) => e.isIntersecting);
            },
            { threshold: 0.05 }
          )
        : null;
    obs?.observe(canvas);

    const draw = () => {
      rafId = requestAnimationFrame(draw);
      if (!visible) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 540;
      const h = canvas.clientHeight || 320;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const p = reducedMotion ? 1 : progressRef.current;
      const cx = w / 2;
      const cy = h / 2;
      const scaleX = w * 0.68;
      const scaleY = h * 0.72;

      if (p > 0.55) {
        const gridAlpha = clamp01((p - 0.55) / 0.35) * 0.65;
        ctx.strokeStyle = `rgba(48, 48, 48, ${gridAlpha})`;
        ctx.lineWidth = 1;
        ctx.fillStyle = `rgba(160, 160, 160, ${gridAlpha * 1.15})`;
        ctx.font = "500 11px Inter, sans-serif";
        ctx.textAlign = "right";
        for (const tick of [230, 210, 190, 170]) {
          const gy = cy + (0.28 - ((tick - 165) / 65) * 0.55) * scaleY;
          ctx.beginPath();
          ctx.moveTo(w * 0.12, gy);
          ctx.lineTo(w * 0.92, gy);
          ctx.stroke();
          ctx.fillText(String(tick), w * 0.095, gy + 4);
        }

        if (p > 0.7) {
          const lineAlpha = clamp01((p - 0.7) / 0.25) * 0.92;
          const mapX = (idx: number) =>
            cx + (-0.56 + (idx / Math.max(1, replay.length - 1)) * 1.12) * scaleX;
          const mapY = (val: number) =>
            cy + (0.28 - ((val - 165) / 65) * 0.55) * scaleY;

          ctx.strokeStyle = `rgba(255, 255, 255, ${lineAlpha * 0.5})`;
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          replay.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(mapX(idx), mapY(pt.baseline));
            else ctx.lineTo(mapX(idx), mapY(pt.baseline));
          });
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.strokeStyle = `rgba(255, 101, 0, ${lineAlpha})`;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          replay.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(mapX(idx), mapY(pt.ml));
            else ctx.lineTo(mapX(idx), mapY(pt.ml));
          });
          ctx.stroke();
        }
      }

      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        let nx: number;
        let ny: number;

        if (p < 0.5) {
          const t = clamp01(p / 0.5);
          const eased = t * t * (3 - 2 * t);
          nx = lerp(pt.bx, pt.sx, eased);
          ny = lerp(pt.by, pt.sy, eased);
        } else {
          const t = clamp01((p - 0.5) / 0.5);
          const eased = 1 - Math.pow(1 - t, 3);
          nx = lerp(pt.sx, pt.tx, eased);
          ny = lerp(pt.sy, pt.ty, eased);
        }

        const x = cx + nx * scaleX;
        const y = cy + ny * scaleY;

        if (p < 0.35) {
          ctx.fillStyle = pt.isSeam ? "rgba(255, 101, 0, 0.95)" : "rgba(255, 255, 255, 0.88)";
        } else if (p < 0.65) {
          ctx.fillStyle = pt.isBaseline ? "rgba(155, 155, 155, 0.72)" : "rgba(255, 101, 0, 0.85)";
        } else {
          ctx.fillStyle = pt.isBaseline ? "rgba(235, 235, 235, 0.72)" : "rgba(255, 101, 0, 0.96)";
        }

        ctx.beginPath();
        ctx.arc(x, y, pt.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    draw();
    return () => {
      cancelAnimationFrame(rafId);
      obs?.disconnect();
    };
  }, [reducedMotion]);

  const selectStage = (idx: number) => {
    setActiveStage(idx);
    progressRef.current = idx === 0 ? 0.05 : idx === 1 ? 0.5 : 0.98;
  };

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      className="home-band band-white particle-band"
      aria-labelledby="how-heading"
    >
      <div className="container">
        <div className="section-head-editorial">
          <span className="kicker-orange">How it works</span>
          <h2 id="how-heading">From match situation to forecast curve</h2>
          <p className="text-muted-dark">
            Scroll or select any step to see the cricket ball turn into data points and converge on
            a first-innings projection.
          </p>
        </div>

        <div className="how-layout">
          <div className="how-canvas-box">
            <canvas
              ref={canvasRef}
              className="how-canvas"
              role="img"
              aria-label="Animation transforming a cricket ball into a score forecast trajectory"
            />
            <div className="how-canvas-legend">
              <span>
                <i className="dot-solid-orange" /> CricForecast ML
              </span>
              <span>
                <i className="dot-solid-grey" /> Run-rate projection
              </span>
            </div>
          </div>

          <div className="how-steps">
            {STAGES.map((stage) => {
              const active = activeStage === stage.id;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => selectStage(stage.id)}
                  className={`how-step-item ${active ? "is-active" : ""}`}
                >
                  <span className="how-step-num tabular-nums">{stage.num}.</span>
                  <div>
                    <h3>{stage.title}</h3>
                    <p>{stage.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
