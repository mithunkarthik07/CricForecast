import { useEffect, useRef, useState } from "react";
import { VERIFIED_MATCH_REPLAY_1527691 } from "../data/mockData";

interface ParticleItem {
  // Stage 0: cricket ball sphere
  bx: number;
  by: number;
  isSeam: boolean;
  // Stage 1: exploded scatter
  sx: number;
  sy: number;
  // Stage 2: target point along ML prediction or Baseline curve
  tx: number;
  ty: number;
  isBaseline: boolean;
  radius: number;
}

const STAGES = [
  {
    id: 0,
    tag: "01 · Match Situation",
    title: "The live crease sets the state.",
    desc: "Current score, overs completed, wickets lost, and the two active batters define what remains in the innings.",
  },
  {
    id: 1,
    tag: "02 · Historical Performance",
    title: "Past innings give context to the numbers.",
    desc: "Venue scoring trends, batting depth, bowling containment, and batter tempo replace guesswork with historical rates.",
  },
  {
    id: 2,
    tag: "03 · Score Prediction",
    title: "The forecast settles on an innings curve.",
    desc: "Instead of simply scaling the current run rate, the model maps realistic acceleration across the remaining overs.",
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
            scrub: 0.65,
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
        // Fallback: native passive scroll observer
        const onScroll = () => {
          const el = sectionRef.current;
          if (!el) return;
          const rect = el.getBoundingClientRect();
          const vh = window.innerHeight || 800;
          const p = clamp01((vh * 0.75 - rect.top) / Math.max(1, rect.height - vh * 0.25));
          progressRef.current = p;
          setActiveStage(p < 0.34 ? 0 : p < 0.68 ? 1 : 2);
        };
        window.addEventListener("scroll", onScroll, { passive: true });
        scrollTriggerCleanup = () => window.removeEventListener("scroll", onScroll);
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
    const canvas = canvasRef.current;
    if (!canvas || isJsdom) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext("2d");
    } catch {
      ctx = null;
    }
    if (!ctx) return;

    const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
    const count = isMobile ? 420 : 960;

    // Normalized particle geometry (-1..1 around canvas center)
    let seed = 4242;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const replay = VERIFIED_MATCH_REPLAY_1527691.points;
    const particles: ParticleItem[] = [];
    for (let i = 0; i < count; i++) {
      // Sphere distribution
      const angle = rand() * Math.PI * 2;
      const dist = Math.sqrt(rand());
      const bx = Math.cos(angle) * dist * 0.34;
      const by = Math.sin(angle) * dist * 0.34;
      const isSeam = Math.abs(bx * 0.75 + by * 0.66) < 0.045;

      // Exploded scatter field
      const sx = (rand() - 0.5) * 1.45;
      const sy = (rand() - 0.5) * 1.05;

      // Target graph coordinate (ML lime vs Baseline lavender)
      const isBaseline = i % 3 === 0;
      const tNorm = i / Math.max(1, count - 1);
      const idxFloat = tNorm * (replay.length - 1);
      const i0 = Math.floor(idxFloat);
      const i1 = Math.min(replay.length - 1, i0 + 1);
      const frac = idxFloat - i0;
      const val = isBaseline
        ? lerp(replay[i0].baseline, replay[i1].baseline, frac)
        : lerp(replay[i0].ml, replay[i1].ml, frac);

      const tx = -0.58 + tNorm * 1.16;
      const normY = (val - 165) / 65; // ~165..230
      const ty = 0.28 - normY * 0.55 + (rand() - 0.5) * 0.015;

      particles.push({
        bx,
        by,
        isSeam,
        sx,
        sy,
        tx,
        ty,
        isBaseline,
        radius: isSeam ? 2.2 : 1.3 + rand() * 1.3,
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
      const w = canvas.clientWidth || 560;
      const h = canvas.clientHeight || 360;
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

      // Subtle coordinate grid, axis ticks + converged curves fade in cleanly
      if (p > 0.25) {
        const phaseLabelAlpha = clamp01(1 - Math.abs(p - 0.5) * 2.5) * 0.55;
        if (phaseLabelAlpha > 0.04) {
          ctx.fillStyle = `rgba(148, 163, 184, ${phaseLabelAlpha})`;
          ctx.font = "600 11px Inter, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("MATCH SITUATION  ->  HISTORICAL ANALYSIS  ->  FINAL SCORE", cx, h - 18);
        }
      }

      if (p > 0.55) {
        const gridAlpha = clamp01((p - 0.55) / 0.35) * 0.5;
        ctx.strokeStyle = `rgba(36, 48, 68, ${gridAlpha})`;
        ctx.lineWidth = 1;
        ctx.fillStyle = `rgba(148, 163, 184, ${gridAlpha * 1.4})`;
        ctx.font = "500 11px Inter, sans-serif";
        ctx.textAlign = "right";
        const yTicks = [230, 210, 190, 170];
        for (let row = 0; row < yTicks.length; row++) {
          const gy = cy + (0.28 - ((yTicks[row] - 165) / 65) * 0.55) * scaleY;
          ctx.beginPath();
          ctx.moveTo(w * 0.12, gy);
          ctx.lineTo(w * 0.92, gy);
          ctx.stroke();
          ctx.fillText(String(yTicks[row]), w * 0.1, gy + 4);
        }
        // Actual final score reference dashed line (212)
        const actualY = cy + (0.28 - ((212 - 165) / 65) * 0.55) * scaleY;
        ctx.strokeStyle = `rgba(52, 211, 153, ${gridAlpha * 1.4})`;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(w * 0.12, actualY);
        ctx.lineTo(w * 0.92, actualY);
        ctx.stroke();
        ctx.setLineDash([]);

        if (p > 0.7) {
          const lineAlpha = clamp01((p - 0.7) / 0.25) * 0.85;
          const mapReplayX = (idx: number) =>
            cx + (-0.58 + (idx / Math.max(1, replay.length - 1)) * 1.16) * scaleX;
          const mapReplayY = (val: number) =>
            cy + (0.28 - ((val - 165) / 65) * 0.55) * scaleY;

          // Baseline curve
          ctx.strokeStyle = `rgba(167, 139, 250, ${lineAlpha * 0.8})`;
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          replay.forEach((pt, idx) => {
            const x = mapReplayX(idx);
            const y = mapReplayY(pt.baseline);
            if (idx === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          });
          ctx.stroke();
          ctx.setLineDash([]);

          // ML curve
          ctx.strokeStyle = `rgba(197, 255, 53, ${lineAlpha})`;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          replay.forEach((pt, idx) => {
            const x = mapReplayX(idx);
            const y = mapReplayY(pt.ml);
            if (idx === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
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
          ctx.fillStyle = pt.isSeam ? "rgba(0, 212, 170, 0.92)" : "rgba(248, 250, 252, 0.84)";
        } else if (p < 0.65) {
          ctx.fillStyle = pt.isBaseline ? "rgba(167, 139, 250, 0.72)" : "rgba(197, 255, 53, 0.78)";
        } else {
          ctx.fillStyle = pt.isBaseline ? "rgba(167, 139, 250, 0.88)" : "rgba(197, 255, 53, 0.96)";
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

  const selectManualStage = (idx: number) => {
    setActiveStage(idx);
    progressRef.current = idx === 0 ? 0.05 : idx === 1 ? 0.5 : 0.98;
  };

  return (
    <section
      ref={sectionRef}
      className="home-section particle-section"
      aria-labelledby="particle-story-heading"
    >
      <div className="container">
        <div className="section-intro">
          <span className="editorial-kicker">How It Works</span>
          <h2 id="particle-story-heading">From Every Ball to the Final Score</h2>
          <p className="muted">
            See how live match context connects with historical scoring data to build a steadier
            first-innings projection.
          </p>
        </div>

        <div className="particle-stage-layout">
          <div className="particle-canvas-frame">
            <canvas
              ref={canvasRef}
              className="particle-canvas"
              role="img"
              aria-label="Interactive particle visualization transforming a cricket ball into a score prediction graph"
            />
            <div className="particle-legend">
              <span className="legend-chip">
                <span className="dot-lime" /> ML Forecast
              </span>
              <span className="legend-chip">
                <span className="dot-lavender" /> Run-Rate Projection
              </span>
              <span className="legend-chip">
                <span className="dot-teal" /> Actual Final Score (212)
              </span>
            </div>
          </div>

          <div className="particle-steps-col">
            {STAGES.map((stage) => {
              const isCurrent = activeStage === stage.id;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => selectManualStage(stage.id)}
                  className={`particle-step-row ${isCurrent ? "is-active" : ""}`}
                >
                  <span className="particle-step-tag">{stage.tag}</span>
                  <h3>{stage.title}</h3>
                  <p>{stage.desc}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
