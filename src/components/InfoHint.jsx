import React from "react";
import { Info } from "lucide-react";

/**
 * Circled-i hint: short explanatory text that would otherwise be a
 * full paragraph, shown as a tooltip on hover/focus instead.
 * Standard pattern for secondary explanations — keeps panels clean
 * without losing the information.
 *
 * Implementation notes (deliberately JS-free):
 * - Tooltip is absolutely positioned and `pointer-events-none`, so
 *   it can never shift layout, block clicks, or cause overlap
 *   problems beyond painting above nearby content (z-40).
 * - Shows on ancestor hover (arbitrary variant, NOT Tailwind's
 *   `group-hover` — that one is gated behind `@media (hover:hover)`
 *   and silently never fires on some devices/headless) and on
 *   `group-focus-within`, so it works with mouse, keyboard focus,
 *   and tap-focus on touch devices.
 * - Width capped at min(240px, 72vw) so it cannot run off-screen.
 * - `align` controls anchoring so the tooltip can never run off
 *   either viewport edge: centered by default; "start"/"end" anchor
 *   one edge to the icon below 640px (centered above); "endAbove"
 *   anchors the right edge at >=640px and centers below; "endAlways"
 *   anchors the right edge at every width — for icons that sit near
 *   the right edge of a narrow panel (heading fills the row) yet
 *   never within one tooltip-width of the viewport's left edge.
 *   "endNarrowCenter": right-anchored normally, but centered at
 *   <=380px — for icons that sit mid-screen on tiny viewports
 *   (e.g. the right column of a 2-column form at 320px), where
 *   right-anchoring runs off the left edge but the icon is far
 *   enough from both edges for a centered tooltip to fit.
 *   Pick based on where the icon sits at each width.
 *   Place the hint just after a heading's text, not at a panel edge.
 * - Do not use inside an `overflow: hidden` ancestor (clips it).
 */
export default function InfoHint({ label, text, align = "center" }) {
  const alignClasses =
    align === "start"
      ? "left-0 sm:left-1/2 sm:-translate-x-1/2"
      : align === "endAlways"
        ? "right-0"
        : align === "endAbove"
        ? "left-1/2 -translate-x-1/2 sm:left-auto sm:right-0 sm:translate-x-0"
        : align === "endNarrowCenter"
          ? "right-0 [@media(max-width:380px)]:right-auto [@media(max-width:380px)]:left-1/2 [@media(max-width:380px)]:-translate-x-1/2"
        : align === "end"
          ? "right-0 sm:right-auto sm:left-1/2 sm:-translate-x-1/2"
        : "left-1/2 -translate-x-1/2";
  return (
    <span className="group relative inline-flex align-middle">
      <button
        type="button"
        aria-label={label || text}
        className="inline-flex cursor-help items-center justify-center rounded-full text-sage transition-colors hover:text-brand focus-visible:text-brand focus-visible:outline-none"
      >
        <Info size={16} />
      </button>
      <span
        role="tooltip"
        className={`pointer-events-none absolute bottom-full z-40 mb-[6px] w-max rounded-[8px] bg-ink px-[10px] py-[6px] text-left text-[12px] font-normal leading-[1.45] text-white opacity-0 shadow-md transition-opacity duration-150 [.group:hover_&]:opacity-100 group-focus-within:opacity-100 ${alignClasses}`}
        style={{ maxWidth: "min(240px, 72vw)" }}
      >
        {text}
      </span>
    </span>
  );
}
