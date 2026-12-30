import { useEffect, useRef, useState } from "react";

interface AnimatedCounterProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  durationMs?: number;
}

export function AnimatedCounter({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  durationMs = 550,
}: AnimatedCounterProps) {
  const [displayValue, setDisplayValue] = useState(value);
  const elRef = useRef<HTMLSpanElement | null>(null);
  const animatedOnceRef = useRef(false);
  const previousValueRef = useRef(value);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const isJsdom =
      typeof navigator !== "undefined" && navigator.userAgent.toLowerCase().includes("jsdom");

    if (prefersReduced || isJsdom || typeof requestAnimationFrame === "undefined") {
      setDisplayValue(value);
      previousValueRef.current = value;
      return;
    }

    const startVal = animatedOnceRef.current ? previousValueRef.current : 0;
    const endVal = value;
    previousValueRef.current = value;

    const startAnimation = () => {
      animatedOnceRef.current = true;
      const startTime = performance.now();
      let rafId = 0;

      const tick = (now: number) => {
        const progress = Math.min(1, (now - startTime) / durationMs);
        const eased = 1 - Math.pow(1 - progress, 3);
        setDisplayValue(startVal + (endVal - startVal) * eased);
        if (progress < 1) {
          rafId = requestAnimationFrame(tick);
        } else {
          setDisplayValue(endVal);
        }
      };

      rafId = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(rafId);
    };

    const node = elRef.current;
    if (!node || typeof IntersectionObserver === "undefined" || animatedOnceRef.current) {
      return startAnimation();
    }

    let cleanupAnim: (() => void) | undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          cleanupAnim = startAnimation();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(node);

    return () => {
      observer.disconnect();
      cleanupAnim?.();
    };
  }, [value, durationMs]);

  const formatted = displayValue.toFixed(decimals);
  return (
    <span ref={elRef} className="tabular-nums">
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
