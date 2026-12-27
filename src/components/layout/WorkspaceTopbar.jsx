import React from "react";
import { Link } from "react-router-dom";
import { Menu } from "lucide-react";
import { Avatar } from "../UI";
import initials from "../../utils/initials";
import Notifications from "../Notifications";

/**
 * WorkspaceTopbar
 *
 * The header above the page content. On small screens the menu button opens
 * the sidebar drawer; on desktop it collapses/expands the sidebar column.
 *
 * Props
 *   role, data        workspace role and data
 *   activeSection     current navigation section (breadcrumb prefix)
 *   activeTitle       human-readable page title (breadcrumb tail)
 *   smallScreen       true below the 700px breakpoint
 *   drawerOpen        mobile drawer state
 *   desktopCollapsed  desktop sidebar state
 *   onToggleMenu      switches between drawer and collapse behaviour
 *   saving            true while a save is in flight
 *   dismissKey        changes when the layout changes, used by Notifications
 */
export default function WorkspaceTopbar({
  role,
  data,
  activeSection,
  activeTitle,
  smallScreen,
  drawerOpen,
  desktopCollapsed,
  onToggleMenu,
  update,
  saving,
  dismissKey,
}) {
  return (
    <header className="flex h-[72px] items-center justify-between bg-white px-[36px] border-b border-line [@media(min-width:701px)_and_(max-width:1250px)]:px-[25px] [@media(max-width:700px)]:h-[60px] [@media(max-width:700px)]:px-[17px]">
      <button
        className={`icon-button ${smallScreen ? "mobile-menu" : "desktop-menu"} inline-flex items-center justify-center w-[34px] h-[34px] min-w-[34px] min-h-[38px] rounded-[8px] border border-[#d8d4c6] bg-white cursor-pointer !transition-[background] !duration-[120ms] !ease-[ease]`}
        aria-label={
          smallScreen
            ? "Open navigation"
            : desktopCollapsed
              ? "Show sidebar"
              : "Hide sidebar"
        }
        aria-expanded={smallScreen ? drawerOpen : !desktopCollapsed}
        aria-controls="workspace-navigation"
        onClick={onToggleMenu}
      >
        <Menu size={22} />
      </button>
      <div className="flex gap-[12px] text-[14px] text-[#65755f] min-w-0 mr-auto [@media(max-width:700px)]:gap-[8px] [@media(max-width:700px)]:text-[13px]">
        {activeSection?.label !== activeTitle && (
          <>
            {activeSection?.label || "Workspace"}
            <span className="text-[#c5c9c1]">/</span>
          </>
        )}
        <strong className="font-medium text-[#344c35] whitespace-nowrap overflow-hidden text-ellipsis">{activeTitle}</strong>
      </div>
      <div className="flex items-center gap-[16px] [@media(max-width:700px)]:gap-[8px]">
        <Link className="inline-flex items-center gap-[8px] border border-line rounded-[8px] p-[7px_12px] text-[#506649] text-[13px] whitespace-nowrap [@media(max-width:1020px)]:hidden" to="/account">
          <span
            className={`w-[5px] h-[5px] rounded-[50%] ${data.remote ? "bg-[var(--green)]" : "bg-[#839465]"}`}
          />
          {role === "admin"
            ? "Admin"
            : role === "faculty"
              ? "Faculty"
              : "Student"}{" "}
          workspace
        </Link>
        <span className="h-[19px] w-[1px] bg-[var(--border)] [@media(max-width:700px)]:hidden" />
        <Notifications
          items={data.notifications}
          update={update}
          saving={saving}
          dismissKey={dismissKey}
        />
        <Link
          to="/profile"
          aria-label={`My profile — ${initials(data.profile.name)}`}
        >
          <Avatar name={initials(data.profile.name)} small />
        </Link>
      </div>
    </header>
  );
}
