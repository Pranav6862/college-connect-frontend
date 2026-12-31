import { useEffect, useRef } from "react";

/**
 * SpotlightCard (React Bits, adapted)
 *
 * A surface with a soft radial glow that follows the cursor: the
 * overlay's gradient centre tracks --mouse-x/--mouse-y and fades in
 * on hover. The overlay is purely decorative (pointer-events none)
 * and sits behind positioned children, so it tints translucent
 * surfaces without washing out text.
 *
 * Props
 *   spotlightColor  rgba colour at the glow centre
 *   spotlightRadius glow radius in px
 *   className       applied to the outer element
 *   style           applied to the outer element
 */
export default function SpotlightCard({
  children,
  className = "",
  style,
  spotlightColor = "rgba(255, 255, 255, 0.25)",
  spotlightRadius = 300,
}) {
  const divRef = useRef(null);
  const rafRef = useRef(0);
  const posRef = useRef(null);

  useEffect(() => () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
  }, []);

  // rAF-throttled: at most one style write per frame, so fast mouse
  // movement across the panel never forces layout thrash.
  const handleMouseMove = (e) => {
    posRef.current = [e.clientX, e.clientY];
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      const el = divRef.current;
      if (!el || !posRef.current) return;
      const rect = el.getBoundingClientRect();
      el.style.setProperty("--mouse-x", `${posRef.current[0] - rect.left}px`);
      el.style.setProperty("--mouse-y", `${posRef.current[1] - rect.top}px`);
      el.style.setProperty("--spot-opacity", "1");
    });
  };
  const handleMouseLeave = () => {
    if (!divRef.current) return;
    divRef.current.style.setProperty("--spot-opacity", "0");
  };

  return (
    <div
      ref={divRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`rb-spotlight-card relative overflow-hidden ${className}`}
      style={{
        "--mouse-x": "50%",
        "--mouse-y": "50%",
        "--spot-opacity": 0,
        ...style,
      }}
    >
      <div
        aria-hidden="true"
        className="rb-spotlight-overlay pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500"
        style={{
          background: `radial-gradient(${spotlightRadius}px circle at var(--mouse-x) var(--mouse-y), ${spotlightColor}, transparent 100%)`,
          opacity: "var(--spot-opacity, 0)",
        }}
      />
      {children}
    </div>
  );
}
