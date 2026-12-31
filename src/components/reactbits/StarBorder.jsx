/**
 * StarBorder (React Bits, adapted)
 *
 * A bordered surface whose edge is lit by a slowly rotating conic
 * gradient, so a highlight travels around the border like a star
 * orbiting it. The rim is created by padding the outer element by
 * `thickness` and letting the rotating layer show through; the inner
 * content surface covers the middle. The `rb-rotate` animation and
 * its reduced-motion guard live in src/styles.css.
 *
 * Props
 *   as               element/component to render (default "button")
 *   color            colour of the travelling highlight
 *   speed            seconds per revolution
 *   thickness        border thickness in px
 *   className        applied to the outer element (sizing/margin)
 *   contentClassName applied to the inner surface (padding/bg/layout)
 *   ...rest          forwarded to the outer element (onClick, aria-*, …)
 */
export default function StarBorder({
  as: Component = "button",
  className = "",
  contentClassName = "",
  color = "white",
  speed = 6,
  thickness = 1,
  children,
  style,
  ...rest
}) {
  return (
    <Component
      className={`relative inline-block overflow-hidden ${className}`}
      style={{ padding: `${thickness}px`, ...style }}
      {...rest}
    >
      <div
        aria-hidden="true"
        className="rb-star-layer rb-rotate absolute -inset-[150%]"
        style={{
          background: `conic-gradient(from 0deg, transparent 0deg, ${color} 60deg, transparent 140deg, transparent 180deg, ${color} 240deg, transparent 320deg)`,
          animationDuration: `${speed}s`,
        }}
      />
      <div className={contentClassName}>{children}</div>
    </Component>
  );
}
