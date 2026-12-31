import { useCallback, useState } from "react";

/**
 * ShinyText (React Bits, adapted)
 *
 * Renders text with a moving shine gradient sweeping across it. The
 * `rb-shine` keyframes and reduced-motion guard live in src/styles.css.
 *
 * Props
 *   text         the string to render
 *   disabled     stop the animation (static gradient text)
 *   speed        seconds per sweep
 *   color        base text colour
 *   shineColor   colour of the moving highlight band
 *   spread       gradient angle in degrees
 *   yoyo         sweep back and forth instead of looping one way
 *   pauseOnHover pause while the pointer is over the text
 *   direction    "left" | "right" sweep direction
 *   delay        seconds to wait before the first sweep
 */
export default function ShinyText({
  text,
  disabled = false,
  speed = 5,
  className = "",
  color = "#b5b5b5",
  shineColor = "#ffffff",
  spread = 120,
  yoyo = false,
  pauseOnHover = false,
  direction = "left",
  delay = 0,
}) {
  const [isPaused, setIsPaused] = useState(false);
  const gradientStyle = {
    backgroundImage: `linear-gradient(${spread}deg, ${color} 0%, ${color} 35%, ${shineColor} 50%, ${color} 65%, ${color} 100%)`,
    backgroundSize: "200% auto",
    WebkitBackgroundClip: "text",
    backgroundClip: "text",
    WebkitTextFillColor: "transparent",
    animationDuration: `${speed}s`,
    animationDelay: `${delay}s`,
    animationDirection: direction === "right" ? "reverse" : yoyo ? "alternate" : "normal",
    animationPlayState: disabled || isPaused ? "paused" : "running",
  };
  const handleMouseEnter = useCallback(() => {
    if (pauseOnHover) setIsPaused(true);
  }, [pauseOnHover]);
  const handleMouseLeave = useCallback(() => {
    if (pauseOnHover) setIsPaused(false);
  }, [pauseOnHover]);

  return (
    <span
      className={`rb-shiny-text inline-block ${className}`}
      style={gradientStyle}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {text}
    </span>
  );
}
