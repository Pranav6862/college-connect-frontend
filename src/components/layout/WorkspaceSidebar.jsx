import React from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import { GraduationCap, Plus, Settings, X } from "lucide-react";
import { Avatar } from "../UI";
import { previewIdentity } from "../../utils/previewIdentity";
import { Button } from "../ui/button";
import ShinyText from "../reactbits/ShinyText";
import StarBorder from "../reactbits/StarBorder";
import SpotlightCard from "../reactbits/SpotlightCard";
import ClickSpark from "../reactbits/ClickSpark";
import Magnet from "../reactbits/Magnet";
import CircularText from "../reactbits/CircularText";

/**
 * WorkspaceSidebar
 *
 * The left-hand navigation panel. It has two modes that share one markup tree:
 *
 *   - Desktop: a persistent column that can be collapsed (`sidebar-collapsed`
 *     on the app shell) or shown.
 *   - Mobile (<= 700px): an overlay drawer opened by the topbar menu button.
 *
 * Accessibility is handled by the caller through `inert` / `aria-hidden` while
 * the sidebar is off-screen, so the markup stays identical in both modes.
 *
 * Props
 *   role            "student" | "faculty" | "admin" — controls labels and nav items
 *   data            workspace data (read-only here)
 *   nav             navigation sections from data/navigation.js
 *   activeSection   the section matching the current URL
 *   pending         number of pending team invitations, shown as a badge
 *   drawerOpen      true when the mobile drawer is open
 *   navigationHidden true when the panel is collapsed/off-screen
 *   onNavigate      called after a link is followed (closes the mobile drawer)
 *   onClose         called by the close button / role switch
 *   onOpenModal     opens a create dialog, e.g. onOpenModal("post")
 *   onRoleChange    changes the preview role (local prototype mode only)
 *   signInLabel     text for the account link at the bottom
 */
export default function WorkspaceSidebar({
  role,
  data,
  nav,
  activeSection,
  pending,
  drawerOpen,
  navigationHidden,
  onNavigate,
  onClose,
  onOpenModal,
  onRoleChange,
  signInLabel,
}) {
  const identity = previewIdentity(data, role);
  const reduceMotion = useReducedMotion();
  return (
    <aside
      id="workspace-navigation"
      inert={navigationHidden ? true : undefined}
      aria-hidden={navigationHidden ? true : undefined}
      role={drawerOpen ? "dialog" : undefined}
      aria-modal={drawerOpen ? true : undefined}
      aria-label="Workspace navigation"
      // Floating curved panel: inset by 14px on every side inside the
      // --sidebar-width footprint (app-body margin is unchanged), deep
      // radius, soft shadow, and a layered green gradient with glow
      // pools so the panel reads designed rather than a flat slab.
      style={{
        backgroundImage:
          "radial-gradient(480px circle at 0% 0%, rgba(126, 211, 166, 0.20), transparent 62%), radial-gradient(420px circle at 110% 100%, rgba(94, 156, 214, 0.12), transparent 60%), linear-gradient(165deg, #1f4a35 0%, #173a2a 48%, #0f261b 100%)",
      }}
      className={`sidebar ${drawerOpen ? "is-open" : ""} fixed top-[14px] bottom-[14px] left-[14px] w-[calc(var(--sidebar-width)-28px)] rounded-[26px] border border-white/10 shadow-[0_20px_55px_rgba(13,34,24,0.35)] text-[#e4ebe6] p-[24px_14px_0] flex flex-col z-[30] overflow-y-auto overflow-x-hidden [@media(max-width:700px)]:w-[285px] [@media(max-width:700px)]:max-w-[calc(100vw-28px)] [@media(max-width:700px)]:pt-[26px] [@media(max-width:700px)]:h-auto!`}
    >
      {/* React Bits ClickSpark: a soft burst of sparks on any click in
          the panel. Layout-neutral (display:contents wrapper); the
          canvas itself is pointer-events-none over the panel. */}
      <ClickSpark sparkColor="#a7e8c5" sparkSize={7} sparkRadius={16} sparkCount={8} duration={450} easing="easeOut">
      <Button
         variant="ghost" className="icon-button sidebar-close hidden items-center justify-center w-[34px] h-[34px] min-w-[34px] min-h-[38px] rounded-[8px] border border-line bg-white cursor-pointer !transition-[background] !duration-[120ms] !ease-[ease]"
        aria-label="Close navigation"
        onClick={onClose}
      >
        <X size={20} />
      </Button>
      <Link className="brand flex items-center gap-[8px] px-[6px] py-0 text-[16px] font-semibold tracking-[-0.02em] text-white whitespace-nowrap" to="/">
        <span className="inline-flex items-center justify-center bg-gradient-to-br from-[#3d9970] to-[#14532d] shadow-[0_8px_20px_rgba(0,0,0,0.35)] rounded-[11px] w-[34px] h-[34px] text-white shrink-0">
          <GraduationCap size={18} />
        </span>
        <span role="img" aria-label="collegeconnect">
          <span aria-hidden="true" className="contents">
            <ShinyText text="college" className="font-bold" color="#eafff3" shineColor="#ffffff" speed={4.5} />
            <ShinyText text="connect" className="font-normal" color="#9fc4ae" shineColor="#eafff3" speed={4.5} />
          </span>
        </span>
      </Link>
      <div className="flex items-center justify-between m-[24px_14px_10px]">
        <div className="nav-label text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9eb0a5]">Workspace</div>
        {/* React Bits CircularText: slow-spinning ring badge, parked at
            the right end of the section label row (the brand row itself
            is full-width, so the ring lives here instead). */}
        <CircularText
          text="College Connect • Student Workspace • "
          onHover="pause"
          spinDuration={18}
          className="w-[42px] h-[42px] text-[8px] text-[#7fae97]"
        />
      </div>
      <nav className="main-nav flex flex-col gap-[8px]" aria-label="Main navigation">
        {nav.map(({ id, path, icon: Icon, label }) => {
          const isActive = activeSection?.id === id;
          return (
            <SpotlightCard
              key={id}
              className="rounded-[14px]"
              spotlightColor="rgba(170, 240, 205, 0.16)"
              spotlightRadius={120}
            >
            <Link
              to={path}
              onClick={onNavigate}
              className={`${isActive ? "active" : ""} relative isolate flex items-center text-[15px] text-[#cfd9d2] p-[11px_14px] rounded-[14px] min-h-[46px] border border-transparent !transition-[background,color,transform] !duration-[200ms] hover:translate-x-[3px]`}
              aria-current={isActive ? "page" : undefined}
            >
              {/* Sliding active pill (Motion layout animation): the white
                  capsule springs between items as the section changes.
                  Falls back to a static pill under reduced-motion. The
                  legacy .active CSS keeps the colour/weight in sync. */}
              {isActive &&
                (reduceMotion ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-[14px] bg-white shadow-[0_8px_20px_rgba(0,0,0,0.28)]"
                  />
                ) : (
                  <motion.span
                    aria-hidden="true"
                    layoutId="sidebar-active-pill"
                    className="absolute inset-0 rounded-[14px] bg-white shadow-[0_8px_20px_rgba(0,0,0,0.28)]"
                    transition={{
                      type: "spring",
                      stiffness: 480,
                      damping: 42,
                      mass: 0.9,
                    }}
                  />
                ))}
              <span className="relative z-10 flex flex-1 items-center gap-[12px] min-w-0">
                <Icon size={18} />
                <span>{label}</span>
                {id === "teams" && pending > 0 && (
                  <span className={`ml-auto rounded-full px-[8px] py-[2px] text-xs font-semibold ${isActive ? "bg-[#14532d]/10 text-[#14532d]" : "bg-white/15 text-white"}`}>{pending}</span>
                )}
              </span>
            </Link>
            </SpotlightCard>
          );
        })}
      </nav>
      {role === "student" && (
        /* React Bits StarBorder: a highlight orbits the border. The
           outer element is the real <button> (same click behaviour);
           the travelling light shows through the 1.5px rim. */
        <StarBorder
          as="button"
          type="button"
          aria-label="Create Post"
          color="#8fe3b8"
          speed={5}
          thickness={1.5}
          className="sidebar-create block w-full m-[16px_2px_0] rounded-[16px] cursor-pointer text-left"
          contentClassName="relative z-10 flex items-center gap-[10px] px-[14px] py-[12px] rounded-[14.5px] bg-[#153626] font-medium text-[14px] text-[#d9e3dc] transition-colors duration-200 hover:bg-[#1b4430] hover:text-white"
          onClick={() => {
            onNavigate();
            onOpenModal("post");
          }}
        >
          <Plus size={17} />
          Create Post
        </StarBorder>
      )}
      <div className="sidebar-bottom mt-auto pt-[20px]">
        <label className="role-switch flex items-center justify-between gap-[8px] text-[12px] text-[#b3c2b8] m-[0_6px_14px]">
          <span className="shrink-0 whitespace-nowrap">{data.remote ? "Account role" : "View as"}</span>
          <select
            className="!px-[8px] !py-[5px] !bg-[#1e382b] !text-white !border-white/15 !min-h-[34px] !text-[13px] rounded-full flex-1 min-w-0"
            aria-label="View as role"
            disabled={!!data.remote}
            value={role}
            onChange={(e) => {
              onRoleChange(e.target.value);
              onClose();
            }}
          >
            <option value="student">Student</option>
            <option value="faculty">Faculty</option>
            <option value="admin">Administrator</option>
          </select>
        </label>
        <Link to="/account" className="text-link inline-flex items-center gap-[8px] px-[6px] py-[4px] mb-[12px] text-[#cfd9d2] text-[12px] font-medium hover:text-white !transition-[color] !duration-[120ms] !ease-[ease]">
          {signInLabel}
        </Link>
        <SpotlightCard
          className="rounded-[18px] m-[2px_0_16px]"
          spotlightColor="rgba(170, 240, 205, 0.14)"
          spotlightRadius={160}
        >
          <Link className="sidebar-profile flex items-center gap-[9px] bg-white/5 border border-white/10 rounded-[18px] p-[11px_12px] hover:bg-white/10 transition-colors duration-200" to="/profile" onClick={onNavigate}>
            <Avatar name={identity.initials} color="sage" />
            <div className="min-w-0 flex-1">
              <strong className="block text-[13px] font-semibold tracking-[-0.01em] text-[#f0f5e8] truncate">{identity.name}</strong>
              {identity.sub && (
                <span className="block text-[11px] text-[#9fb893] leading-[1.5] mt-[2px]">
                  {identity.sub}
                </span>
              )}
            </div>
            {/* React Bits Magnet: the gear drifts toward the cursor.
                padding widens the attraction area while the negative
                margins cancel it out of layout. */}
            <Magnet padding={48} magnetStrength={4} disabled={reduceMotion} innerClassName="shrink-0">
              <Settings size={16} className="text-[#b9c7be] shrink-0 transition-transform duration-300 hover:rotate-45" />
            </Magnet>
          </Link>
        </SpotlightCard>
      </div>
      </ClickSpark>
    </aside>
  );
}
