import React from "react";
import { Link } from "react-router-dom";
import { Menu } from "lucide-react";
import { Avatar } from "../UI";
import { previewIdentity } from "../../utils/previewIdentity";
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
  const identity = previewIdentity(data, role);
  return (
    /* Floating bar, same family as the floating sidebar panel: inset
       14px from the top/right edges (top aligns with the sidebar's top,
       right inset mirrors its left inset), rounded corners, full border
       and a soft shadow — so no hard square edge is left sitting next
       to the panel. Left inset is 0 while expanded (the app-body offset
       already leaves the 14px channel beside the panel), 14px when the
       desktop sidebar is collapsed, 12px on mobile. */
    <header className={`flex h-[72px] items-center justify-between gap-[14px] bg-white px-[36px] border border-line rounded-[20px] shadow-[0_10px_30px_rgba(13,34,24,0.08)] mt-[14px] mr-[14px] ${desktopCollapsed && !smallScreen ? "ml-[14px]" : "ml-0"} [@media(min-width:701px)_and_(max-width:1250px)]:px-[25px] [@media(max-width:700px)]:h-[60px] [@media(max-width:700px)]:px-[17px] [@media(max-width:700px)]:mt-[12px] [@media(max-width:700px)]:mr-[12px] [@media(max-width:700px)]:ml-[12px] [@media(max-width:700px)]:rounded-[16px]`}>
      <button
        className={`icon-button ${smallScreen ? "mobile-menu" : "desktop-menu"} inline-flex shrink-0 items-center justify-center w-[36px] h-[36px] min-w-[36px] min-h-[36px] rounded-[8px] border border-line bg-white cursor-pointer !transition-[background] !duration-[120ms] !ease-[ease]`}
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
      <div className="flex gap-[12px] text-[14px] text-muted-foreground min-w-0 mr-auto [@media(max-width:700px)]:gap-[8px] [@media(max-width:700px)]:text-[13px]">
        {activeSection?.label !== activeTitle && (
          <>
            {activeSection?.label || "Workspace"}
            <span className="text-border-strong">/</span>
          </>
        )}
        <strong className="font-medium text-ink whitespace-nowrap overflow-hidden text-ellipsis">{activeTitle}</strong>
      </div>
      <div className="flex items-center gap-[16px] [@media(max-width:700px)]:gap-[8px]">
        <Link className="inline-flex items-center gap-[8px] border border-line rounded-[8px] p-[7px_12px] text-muted-foreground text-[13px] whitespace-nowrap [@media(max-width:1020px)]:hidden" to="/account">
          <span
            className={`w-[6px] h-[6px] rounded-[50%] ${data.remote ? "bg-brand" : "bg-muted-foreground"}`}
          />
          {role === "admin"
            ? "Admin"
            : role === "faculty"
              ? "Faculty"
              : "Student"}{" "}
          workspace
        </Link>
        <span className="h-[19px] w-px bg-line [@media(max-width:700px)]:hidden" />
        <Notifications
          items={data.notifications}
          update={update}
          saving={saving}
          dismissKey={dismissKey}
        />
        <Link
          to="/profile"
          aria-label={`My profile — ${identity.initials}`}
        >
          <Avatar name={identity.initials} small />
        </Link>
      </div>
    </header>
  );
}
