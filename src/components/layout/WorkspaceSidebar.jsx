import React from "react";
import { Link } from "react-router-dom";
import { GraduationCap, Plus, Settings, X } from "lucide-react";
import { Avatar } from "../UI";
import initials from "../../utils/initials";
import { Button } from "../ui/button";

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
  return (
    <aside
      id="workspace-navigation"
      inert={navigationHidden ? true : undefined}
      aria-hidden={navigationHidden ? true : undefined}
      role={drawerOpen ? "dialog" : undefined}
      aria-modal={drawerOpen ? true : undefined}
      aria-label="Workspace navigation"
      className={`sidebar ${drawerOpen ? "is-open" : ""} fixed top-0 bottom-0 left-0 w-[var(--sidebar-width)] bg-forest border-0 text-[#e4ebe6] p-[26px_18px_0] flex flex-col z-[30] overflow-y-auto [@media(max-width:700px)]:w-[285px] [@media(max-width:700px)]:max-w-[calc(100vw-40px)] [@media(max-width:700px)]:pt-[29px]`}
    >
      <Button
         variant="ghost" className="icon-button sidebar-close hidden items-center justify-center w-[34px] h-[34px] min-w-[34px] min-h-[38px] rounded-[8px] border border-line bg-white cursor-pointer !transition-[background] !duration-[120ms] !ease-[ease]"
        aria-label="Close navigation"
        onClick={onClose}
      >
        <X size={20} />
      </Button>
      <Link className="brand flex items-center gap-[10px] px-[6px] py-0 text-[20px] font-semibold tracking-[-0.02em] text-white whitespace-nowrap" to="/">
        <span className="inline-flex items-center justify-center bg-brand rounded-lg w-[34px] h-[34px] text-white">
          <GraduationCap size={20} />
        </span>
        <span>
          college<span className="font-normal text-[#b9c7be]">connect</span>
        </span>
      </Link>
      <div className="nav-label text-[12px] font-medium text-[#9eb0a5] m-[28px_10px_10px]">Workspace</div>
      <nav className="main-nav flex flex-col gap-[4px]" aria-label="Main navigation">
        {nav.map(({ id, path, icon: Icon, label }) => (
          <Link
            key={id}
            to={path}
            onClick={onNavigate}
            className={`${activeSection?.id === id ? "active" : ""} flex items-center gap-[12px] text-[15px] text-[#cfd9d2] p-[11px_14px] rounded-[8px] min-h-[44px] border border-transparent !transition-[background,color] !duration-[120ms] !ease-[ease]`}
            aria-current={activeSection?.id === id ? "page" : undefined}
          >
            <Icon size={18} />
            <span>{label}</span>
            {id === "teams" && pending > 0 && (
              <span className="ml-auto bg-white/15 text-white rounded-[6px] px-[7px] py-[2px] text-xs font-semibold">{pending}</span>
            )}
          </Link>
        ))}
      </nav>
      {role === "student" && (
        <button
          aria-label="Create Post"
           className="sidebar-create flex items-center gap-[10px] m-[16px_4px_0] p-[14px_10px] border-t border-white/10 font-medium text-[14px] text-[#d9e3dc] hover:text-white rounded-[8px]"
          onClick={() => {
            onNavigate();
            onOpenModal("post");
          }}
        >
          <Plus size={17} />
          Create Post
        </button>
      )}
      <div className="sidebar-bottom mt-auto pt-[20px]">
        <label className="role-switch flex items-center justify-between gap-[8px] text-[12px] text-[#b3c2b8] m-[0_6px_14px]">
          {data.remote ? "Account role" : "View as"}
          <select
            className="!px-[8px] !py-[5px] !bg-[#1e382b] !text-white !border-white/15 !min-h-[34px] !text-[13px] rounded-[6px] w-[124px]"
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
        <Link to="/account" className="text-link inline-flex items-center gap-[8px] px-[6px] py-[4px] mb-[12px] text-[#cfd9d2] text-[13px] font-medium hover:text-white !transition-[color] !duration-[120ms] !ease-[ease]">
          {signInLabel}
        </Link>
        <Link className="sidebar-profile flex items-center gap-[10px] bg-black/20 border-t border-white/10 m-[0_-18px] p-[18px]" to="/profile" onClick={onNavigate}>
          <Avatar name={initials(data.profile.name)} color="sage" />
          <div className="min-w-0 flex-1">
            <strong className="block text-[14px] font-semibold text-white truncate">{data.profile.name}</strong>
            {(data.profile.course || data.profile.year) && (
              <span className="block text-[12px] text-[#b9c7be] leading-[1.4]">
                {[data.profile.course, data.profile.year]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            )}
          </div>
          <Settings size={16} className="text-[#b9c7be]" />
        </Link>
      </div>
    </aside>
  );
}
