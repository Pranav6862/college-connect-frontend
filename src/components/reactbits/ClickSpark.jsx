import { useCallback, useEffect, useRef } from "react";

/**
 * ClickSpark (React Bits, adapted)
 *
 * Bursts a ring of short sparks from every click inside the wrapper.
 * The wrapper uses `display: contents`, so it never affects layout —
 * clicks bubble up from descendants, and the canvas stretches over
 * the nearest positioned ancestor (the sidebar <aside>) with
 * pointer-events disabled so it can never block interaction.
 * Sparks are skipped under prefers-reduced-motion.
 *
 * Props
 *   sparkColor    line colour
 *   sparkSize     line length in px
 *   sparkRadius   distance from the click point
 *   sparkCount    number of sparks per burst
 *   duration      burst lifetime in ms
 *   easing        "linear" | "easeIn" | "easeOut" | "easeOutBack"
 *   extraScale    final distance multiplier
 */
export default function ClickSpark({
  sparkColor = "#fff",
  sparkSize = 10,
  sparkRadius = 15,
  sparkCount = 8,
  duration = 400,
  easing = "easeOut",
  extraScale = 1.0,
  children,
}) {
  const canvasRef = useRef(null);
  const sparksRef = useRef([]);
  const rafRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const host = canvas.offsetParent || canvas.parentElement;
    if (!host) return undefined;

    const resize = () => {
      const rect = host.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    observer?.observe(host);
    window.addEventListener("resize", resize);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", resize);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, []);

  const easeFunc = useCallback(
    (t) => {
      switch (easing) {
        case "linear":
          return t;
        case "easeIn":
          return t * t * t;
        case "easeOutBack": {
          const c1 = 1.70158;
          const c3 = c1 + 1;
          return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
        }
        case "easeOut":
        default:
          return 1 - Math.pow(1 - t, 3);
      }
    },
    [easing],
  );

  const animate = useCallback(
    (timestamp) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const sparks = sparksRef.current;
      sparks.forEach((spark) => {
        if (!spark.startTime) spark.startTime = timestamp;
        const elapsed = timestamp - spark.startTime;
        if (elapsed >= duration) return;
        const progress = elapsed / duration;
        const eased = easeFunc(progress);
        const distance = sparkRadius * (1 + eased * 0.5) * extraScale;
        const lineLength = sparkSize * (1 - eased);
        const x1 = spark.x + distance * Math.cos(spark.angle);
        const y1 = spark.y + distance * Math.sin(spark.angle);
        const x2 = spark.x + (distance + lineLength) * Math.cos(spark.angle);
        const y2 = spark.y + (distance + lineLength) * Math.sin(spark.angle);
        ctx.strokeStyle = sparkColor;
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      });

      ctx.restore();

      if (sparks.some((s) => !s.startTime || timestamp - s.startTime < duration)) {
        rafRef.current = requestAnimationFrame(animate);
      } else {
        sparksRef.current = [];
        rafRef.current = null;
      }
    },
    [duration, easeFunc, extraScale, sparkColor, sparkRadius, sparkSize],
  );

  const handleClick = useCallback(
    (e) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const now = performance.now();
      const newSparks = Array.from({ length: sparkCount }, (_, i) => ({
        x,
        y,
        angle: (2 * Math.PI * i) / sparkCount + Math.random() * 0.3,
        startTime: now,
      }));
      sparksRef.current.push(...newSparks);
      if (!rafRef.current) rafRef.current = requestAnimationFrame(animate);
    },
    [animate, sparkCount],
  );

  return (
    <div className="contents" onClick={handleClick}>
      {children}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="rb-clickspark-canvas pointer-events-none absolute inset-0 z-40"
      />
    </div>
  );
}
