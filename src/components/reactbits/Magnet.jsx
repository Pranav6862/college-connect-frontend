import { useEffect, useRef } from "react";

/**
 * Magnet (React Bits, adapted)
 *
 * Wraps its children so they drift toward the cursor while it is
 * nearby and spring back on leave. The visible padding is cancelled
 * by an equal negative margin, so layout is unchanged. Disabled
 * automatically under prefers-reduced-motion.
 *
 * Performance: pointer tracking is rAF-throttled and writes the
 * inner element's transform directly (no React state), so moving
 * the mouse across the page never triggers re-renders.
 *
 * Props
 *   padding            attraction area in px around the children
 *   disabled           turn the effect off
 *   magnetStrength     divisor: higher = subtler pull
 *   activeTransition   transition while following the cursor
 *   inactiveTransition transition while returning to rest
 *   wrapperClassName   class for the outer wrapper
 *   innerClassName     class for the moving inner element
 */
export default function Magnet({
  children,
  padding = 100,
  disabled = false,
  magnetStrength = 2,
  activeTransition = "transform 0.3s ease-out",
  inactiveTransition = "transform 0.5s ease-in-out",
  wrapperClassName = "",
  innerClassName = "",
}) {
  const wrapRef = useRef(null);
  const innerRef = useRef(null);

  useEffect(() => {
    if (disabled) return undefined;
    if (!wrapRef.current || !innerRef.current) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    let raf = 0;
    let lastEvent = null;
    let hovering = false;

    const apply = () => {
      raf = 0;
      const wrap = wrapRef.current;
      const inner = innerRef.current;
      if (!wrap || !inner || !lastEvent) return;
      const { left, top, width, height } = wrap.getBoundingClientRect();
      const centerX = left + width / 2;
      const centerY = top + height / 2;
      const distX = Math.abs(centerX - lastEvent.clientX);
      const distY = Math.abs(centerY - lastEvent.clientY);
      if (distX < width / 2 + padding && distY < height / 2 + padding) {
        if (!hovering) {
          hovering = true;
          inner.style.transition = activeTransition;
        }
        inner.style.transform = `translate3d(${(lastEvent.clientX - centerX) / magnetStrength}px, ${(lastEvent.clientY - centerY) / magnetStrength}px, 0)`;
      } else if (hovering) {
        hovering = false;
        inner.style.transition = inactiveTransition;
        inner.style.transform = "translate3d(0px, 0px, 0)";
      }
    };

    const onMouseMove = (e) => {
      lastEvent = e;
      if (!raf) raf = requestAnimationFrame(apply);
    };

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [padding, disabled, magnetStrength, activeTransition, inactiveTransition]);

  return (
    <div
      ref={wrapRef}
      className={wrapperClassName}
      style={{ position: "relative", padding, margin: -padding }}
    >
      <div
        ref={innerRef}
        className={innerClassName}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          willChange: "transform",
        }}
      >
        {children}
      </div>
    </div>
  );
}
