import { useId, useState } from "react";

/**
 * CircularText (React Bits, adapted)
 *
 * Text set on a circle that slowly rotates forever. The `rb-rotate`
 * animation and its reduced-motion guard live in src/styles.css; the
 * hover only changes playback (pause / spin faster), never layout.
 *
 * Props
 *   text          string laid around the circle (repeat with " • ")
 *   onHover       "pause" | "speedUp" hover behaviour
 *   spinDuration  seconds per revolution at rest
 *   className     sizing/colour classes for the outer span
 *   style         applied to the outer span
 */
export default function CircularText({
  text,
  onHover = "pause",
  spinDuration = 20,
  className = "",
  style,
}) {
  const [hovered, setHovered] = useState(false);
  const rawId = useId().replace(/[:]/g, "");
  const pathId = `rb-circle-${rawId}`;

  const duration =
    hovered && onHover === "speedUp" ? spinDuration / 4 : spinDuration;
  const playState = hovered && onHover === "pause" ? "paused" : "running";

  return (
    <span
      className={`rb-circular-text relative inline-block shrink-0 ${className}`}
      style={style}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <svg
        viewBox="0 0 100 100"
        aria-hidden="true"
        className="rb-rotate absolute inset-0 h-full w-full"
        style={{ animationDuration: `${duration}s`, animationPlayState: playState }}
      >
        <defs>
          <path
            id={pathId}
            d="M 50,50 m -38,0 a 38,38 0 1,1 76,0 a 38,38 0 1,1 -76,0"
            fill="none"
          />
        </defs>
        <text
          className="rb-circular-text-label uppercase"
          fill="currentColor"
          fontSize="8"
          letterSpacing="1.8"
        >
          <textPath href={`#${pathId}`} textLength="236" lengthAdjust="spacingAndGlyphs">
            {text}
          </textPath>
        </text>
      </svg>
    </span>
  );
}
