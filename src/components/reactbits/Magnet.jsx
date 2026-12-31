import { useEffect, useRef, useState } from "react";

/**
 * Magnet (React Bits, adapted)
 *
 * Wraps its children so they drift toward the cursor while it is
 * nearby and spring back on leave. The visible padding is cancelled
 * by an equal negative margin, so layout is unchanged. Disabled
 * automatically under prefers-reduced-motion.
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
  const [isActive, setIsActive] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const ref = useRef(null);

  useEffect(() => {
    if (disabled) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    const handleMouseMove = (e) => {
      if (!ref.current) return;
      const { left, top, width, height } = ref.current.getBoundingClientRect();
      const centerX = left + width / 2;
      const centerY = top + height / 2;
      const distX = Math.abs(centerX - e.clientX);
      const distY = Math.abs(centerY - e.clientY);
      if (distX < width / 2 + padding && distY < height / 2 + padding) {
        setIsActive(true);
        setPosition({
          x: (e.clientX - centerX) / magnetStrength,
          y: (e.clientY - centerY) / magnetStrength,
        });
      } else {
        setIsActive(false);
        setPosition({ x: 0, y: 0 });
      }
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [padding, disabled, magnetStrength]);

  return (
    <div
      ref={ref}
      className={wrapperClassName}
      style={{
        position: "relative",
        padding,
        margin: -padding,
        ...(disabled ? {} : { cursor: "inherit" }),
      }}
    >
      <div
        className={innerClassName}
        style={{
          transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
          transition: isActive ? activeTransition : inactiveTransition,
          willChange: "transform",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {children}
      </div>
    </div>
  );
}
