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
      className={`sidebar ${drawerOpen ? "is-open" : ""} fixed top-0 bottom-0 left-0 w-[260px] bg-[#193e30] border-0 text-[#f0f5e9] p-[36px_22px_0] flex flex-col z-[30] overflow-y-auto [@media(max-width:700px)]:w-[285px] [@media(max-width:700px)]:max-w-[calc(100vw-40px)] [@media(max-width:700px)]:pt-[29px]`}
    >
      <Button
         variant="ghost" className="icon-button sidebar-close hidden items-center justify-center w-[34px] h-[34px] min-w-[34px] min-h-[38px] rounded-[8px] border border-[#d8d4c6] bg-white cursor-pointer !transition-[background] !duration-[120ms] !ease-[ease]"
        aria-label="Close navigation"
        onClick={onClose}
      >
        <X size={20} />
      </Button>
      <Link className="brand flex items-center gap-[10px] px-[4px] py-0 text-[25px] font-bold tracking-[-0.025em] text-[#f7faee] whitespace-nowrap" to="/">
        <span className="inline-flex items-center justify-center bg-brand rounded-lg w-[34px] h-9 text-white">
          <GraduationCap size={24} />
        </span>
        <span>
          college<span className="font-normal">connect</span>
          <small className="block !text-[10px] tracking-[1.45px] text-[#b4c9a8] font-medium mt-[7px]">CAMPUS COLLABORATION</small>
        </span>
      </Link>
      <div className="campus-switch flex gap-[10px] items-center p-[14px_12px] bg-[#244b3b] border border-[rgba(255,255,255,0.08)] rounded-[12px] mt-[36px]">
        <span className="flex bg-white border border-line rounded-[4px] p-[7px] text-[#667260]">
          <GraduationCap size={17} />
        </span>
        <div>
          <strong>Campus workspace</strong>
          <span>
            {role === "student"
              ? "Discover. Build. Learn."
              : role === "faculty"
                ? "Academic management"
                : "Platform management"}
          </span>
        </div>
      </div>
      <div className="nav-label text-[12px] font-semibold tracking-[1.8px] text-[#aec6a4] m-[32px_14px_14px]">WORKSPACE</div>
      <nav className="main-nav flex flex-col gap-[4px]" aria-label="Main navigation">
        {nav.map(({ id, path, icon: Icon, label }) => (
          <Link
            key={id}
            to={path}
            onClick={onNavigate}
            className={`${activeSection?.id === id ? "active" : ""} flex items-center gap-[12px] text-[16px] text-[#c6d5bd] p-[13px_15px] rounded-[12px] min-h-[48px] border border-transparent !transition-[background,color,box-shadow] !duration-[120ms] !ease-[ease]`}
            aria-current={activeSection?.id === id ? "page" : undefined}
          >
            <Icon size={19} />
            <span>{label}</span>
            {id === "teams" && pending > 0 && (
              <span className="ml-auto bg-[#e6ebe0] text-muted-foreground rounded-[6px] px-[7px] py-[2px] text-xs font-medium">{pending}</span>
            )}
          </Link>
        ))}
      </nav>
      {role === "student" && (
        <button
           className="sidebar-create flex items-center gap-[10px] m-[24px_7px_0] p-[24px_7px_12px] border-t border-[rgba(255,255,255,0.14)] font-medium text-[15px] text-[#e3edd6]"
          onClick={() => {
            onNavigate();
            onOpenModal("post");
          }}
        >
          <Plus size={17} />
          Create Post
        </button>
      )}
      <div className="sidebar-bottom mt-auto pt-[36px]">
        <div className="prototype-label flex items-center gap-[8px] text-[12px] tracking-[1.3px] text-[#b2c9a8] m-[0_9px_14px]">
          <span />
          {data.remote ? "CONNECTED · POSTGRESQL" : "LOCAL PROTOTYPE"}
        </div>
        <label className="role-switch flex items-center gap-[6px] text-[13px] text-[#bdceb1] m-[0_8px_20px]">
          {data.remote ? "Account role" : "Preview as"}
          <select
            className="!p-[6px_8px] !bg-[#294e3b] !text-[#eef4e5] !border-[rgba(255,255,255,0.16)] !min-h-[34px] !text-[13px] w-[120px]"
            aria-label="Preview role"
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
        <Link to="/account" className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]">
          {signInLabel}
        </Link>
        <Link className="sidebar-profile flex items-center gap-[10px] bg-[#143728] border-t border-[#365741] m-[0_-22px] p-[22px_20px]" to="/profile" onClick={onNavigate}>
          <Avatar name={initials(data.profile.name)} color="sage" />
          <div>
            <strong>{data.profile.name}</strong>
            {(data.profile.course || data.profile.year) && (
              <span>
                {[data.profile.course, data.profile.year]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            )}
          </div>
          <Settings size={16} />
        </Link>
      </div>
    </aside>
  );
}
