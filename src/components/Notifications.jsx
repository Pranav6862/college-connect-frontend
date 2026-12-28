import React, { useEffect, useRef, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "./ui/button";
import { CountBadge } from "./UI";

export default function Notifications({ items, update, saving, dismissKey }) {
  const [open, setOpen] = useState(false);
  const container = useRef(null);
  const trigger = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const unread = items.filter((item) => !item.read).length;
  useEffect(() => setOpen(false), [location.key, dismissKey]);
  useEffect(() => {
    if (!open) return;
    const dismiss = (event) => {
      if (!container.current?.contains(event.target)) setOpen(false);
    };
    const keyboard = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", keyboard);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", keyboard);
    };
  }, [open]);
  async function read(item) {
    try {
      if (!item.read)
        await update("notifications", (current) =>
          current.map((n) => (n.id === item.id ? { ...n, read: true } : n)),
        );
      setOpen(false);
      navigate(
        item.path ||
          (item.text.includes("Open Library")
            ? "/teams"
            : "/applications?tab=invitations"),
      );
    } catch {
      // The shared write handler reports the failure. Keep the item available.
    }
  }
  return (
    <div className="relative" ref={container}>
      <Button
        ref={trigger}
         variant="ghost" className="icon-button inline-flex items-center justify-center w-[34px] h-[34px] min-w-[34px] min-h-[38px] rounded-[8px] border border-[#d8d4c6] bg-white cursor-pointer !transition-[background] !duration-[120ms] !ease-[ease] relative text-[#6c7868]"
        aria-label="Notifications"
        aria-expanded={open}
        aria-controls="workspace-notifications"
        onClick={() => setOpen((value) => !value)}
      >
        <Bell size={19} />
        {unread > 0 && <i className="absolute top-[7px] right-[7px] h-[5px] w-[5px] rounded-full border border-white bg-brand" />}
      </Button>
      {open && (
        <section
          id="workspace-notifications"
          className="absolute top-[45px] right-[-35px] w-[380px] max-w-[calc(100vw-24px)] bg-white border border-line rounded-[12px] shadow-md z-40 p-0 overflow-hidden [@media(max-width:700px)]:fixed [@media(max-width:700px)]:top-[57px] [@media(max-width:700px)]:right-[12px] [@media(max-width:700px)]:w-[calc(100vw-24px)] [@media(max-width:700px)]:max-h-[75vh]"
          aria-label="Notifications"
        >
          <div className="section-heading flex items-center justify-between gap-[12px] m-0 p-[16px]">
            <h3 className="m-0 flex gap-[8px] items-center">
              Notifications{" "}
              {unread > 0 && <CountBadge>{unread}</CountBadge>}
            </h3>
            <button
               className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[13px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]"
              disabled={!unread || saving}
              onClick={() => {
                const result = update("notifications", (current) =>
                  current.map((item) => ({ ...item, read: true })),
                );
                result?.catch(() => {});
              }}
            >
              <CheckCheck size={14} /> Mark all read
            </button>
          </div>
          {items.length ? (
            <div className="max-h-[min(420px,60vh)] overflow-y-auto">
              {items.map((item) => (
                <button
                  className={`flex items-baseline gap-[8px] w-full p-[16px_18px] text-left border-t border-line text-[14px] leading-[1.6] min-h-[44px] [&:hover]:bg-[#f1f6e9] ${item.read ? "text-[#64775a]" : ""}`}
                  key={item.id}
                  disabled={saving}
                  onClick={() => read(item)}
                >
                  {!item.read && <i className="h-[5px] w-[5px] shrink-0 rounded-[50%] bg-brand" />}
                  <span>{item.text}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="notification-empty px-[20px] py-[28px] text-center border-t border-line text-[#5f7b49]">
              <Bell size={24} />
              <strong>You’re all caught up</strong>
              <p>Project and team updates will appear here.</p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
