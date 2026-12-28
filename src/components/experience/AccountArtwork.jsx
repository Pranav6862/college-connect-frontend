import React, { useEffect, useRef } from "react";
import { GraduationCap, Users, Check } from "lucide-react";

// Real CSS 3D transforms, no WebGL/download/render loop. The entrance plays
// once; pointer movement supplies restrained depth, then the artwork rests.
export default function AccountArtwork() {
  const ref = useRef(null);
  useEffect(() => {
    const element = ref.current;
    let visible = true;
    function update() {
      element.dataset.active = String(visible && !document.hidden);
    }
    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            update();
          })
        : null;
    observer?.observe(element);
    document.addEventListener("visibilitychange", update);
    update();
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  function move(event) {
    if (
      event.pointerType === "touch" ||
      !matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)")
        .matches
    )
      return;
    const bounds = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty(
      "--account-turn",
      `${((event.clientX - bounds.left) / bounds.width - 0.5) * 10}deg`,
    );
    event.currentTarget.style.setProperty(
      "--account-lean",
      `${((event.clientY - bounds.top) / bounds.height - 0.5) * -6}deg`,
    );
  }
  function reset(event) {
    event.currentTarget.style.setProperty("--account-turn", "0deg");
    event.currentTarget.style.setProperty("--account-lean", "0deg");
  }
  return (
    <div
      ref={ref}
      className="relative h-[265px] m-[6px_-20px_4px] perspective-[900px] touch-pan-y [--account-turn:0deg] [--account-lean:0deg] [@media(max-width:1100px)_and_(min-width:701px)]:scale-[0.88] [@media(max-width:1100px)_and_(min-width:701px)]:mx-[-30px] [@media(max-width:700px)]:absolute [@media(max-width:700px)]:right-[-25px] [@media(max-width:700px)]:top-0 [@media(max-width:700px)]:w-[220px] [@media(max-width:700px)]:h-[190px] [@media(max-width:700px)]:m-0 [@media(max-width:700px)]:scale-[0.65] [@media(max-width:700px)]:origin-[center_right]"
      aria-hidden="true"
      onPointerMove={move}
      onPointerLeave={reset}
    >
      <div className="account-art-orbit" />
      <div className="account-art-orbit inner" />
      <div className="account-art-pose">
        <div className="account-art-stack">
          <div className="account-art-base" />
          <div className="account-art-sheet back" />
          <div className="account-art-sheet front">
            <span className="account-art-icon">
              <GraduationCap size={32} />
            </span>
            <i />
            <i />
            <div className="account-art-lines">
              <b />
              <b />
              <b />
            </div>
            <div className="account-art-people">
              <span />
              <span />
              <span />
            </div>
            <span className="account-art-check">
              <Check size={16} />
            </span>
          </div>
          <span className="account-art-tile">
            <Users size={24} />
          </span>
          <span className="account-art-ball one" />
          <span className="account-art-ball two" />
          <span className="account-art-ring" />
        </div>
      </div>
    </div>
  );
}
