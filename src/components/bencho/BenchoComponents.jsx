import React, { useState, useEffect, useRef, useCallback } from "react";
import { Check, Heart, X, Users } from "lucide-react";
import { cn } from "../../lib/utils";

/**
 * Bencho-style interactive components, built with Tailwind CSS to match
 * the College Connect design system. These are inspired by the Bencho.dev
 * block library — interactive React components with micro-interactions.
 *
 * Components:
 *   - LikeButton: animated heart toggle with particle burst
 *   - ToastStack: stacked toast notifications that fan out on hover
 *   - Checklist: interactive checklist with progress
 *   - Huddle: team presence avatars with hover reveal
 *   - ContextMeter: usage meter with animated fill
 *   - StackedBars: activity chart bars with hover
 */

// ─────────────────────────────────────────────
// LikeButton — animated heart toggle with burst
// ─────────────────────────────────────────────
export function LikeButton({ active = false, onToggle, size = 20, className }) {
  const [burst, setBurst] = useState(false);

  const handleClick = () => {
    const nowActive = !active;
    if (nowActive) {
      setBurst(true);
      setTimeout(() => setBurst(false), 600);
    }
    onToggle?.(nowActive);
  };

  return (
    <button
      onClick={handleClick}
      aria-pressed={active}
      aria-label={active ? "Unlike" : "Like"}
      className={cn(
        "inline-flex items-center gap-[6px] rounded-[10px] border px-[12px] py-[7px] text-[13px] font-medium !transition-[all] !duration-[200ms] !ease-[ease]",
        active
          ? "border-[var(--border)] bg-[var(--green-light)] text-[var(--green-dark)]"
          : "border-[var(--border)] bg-white text-[var(--muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--ink)]",
        className,
      )}
    >
      <span className="relative inline-flex">
        <Heart
          size={size}
          className={cn(
            "!transition-[all] !duration-[200ms] !ease-[ease]",
            active && "scale-110 fill-current",
          )}
        />
        {burst && (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="absolute h-[2px] w-[2px] rounded-[50%] bg-[var(--green)]" style={{ animation: "like-burst 0.5s ease-out forwards" }} />
            <span className="absolute h-[2px] w-[2px] rounded-[50%] bg-[var(--green)]" style={{ animation: "like-burst 0.5s ease-out 0.05s forwards", transform: "rotate(45deg)" }} />
            <span className="absolute h-[2px] w-[2px] rounded-[50%] bg-[var(--green)]" style={{ animation: "like-burst 0.5s ease-out 0.1s forwards", transform: "rotate(90deg)" }} />
            <span className="absolute h-[2px] w-[2px] rounded-[50%] bg-[var(--green)]" style={{ animation: "like-burst 0.5s ease-out 0.15s forwards", transform: "rotate(135deg)" }} />
            <span className="absolute h-[2px] w-[2px] rounded-[50%] bg-[var(--green)]" style={{ animation: "like-burst 0.5s ease-out 0.2s forwards", transform: "rotate(180deg)" }} />
            <span className="absolute h-[2px] w-[2px] rounded-[50%] bg-[var(--green)]" style={{ animation: "like-burst 0.5s ease-out 0.25s forwards", transform: "rotate(225deg)" }} />
            <span className="absolute h-[2px] w-[2px] rounded-[50%] bg-[var(--green)]" style={{ animation: "like-burst 0.5s ease-out 0.3s forwards", transform: "rotate(270deg)" }} />
            <span className="absolute h-[2px] w-[2px] rounded-[50%] bg-[var(--green)]" style={{ animation: "like-burst 0.5s ease-out 0.35s forwards", transform: "rotate(315deg)" }} />
          </span>
        )}
      </span>
      {active ? "Liked" : "Like"}
    </button>
  );
}

// ─────────────────────────────────────────────
// ToastStack — stacked toast notifications
// ─────────────────────────────────────────────
export function ToastStack({ toasts = [], onDismiss }) {
  return (
    <div className="pointer-events-none fixed bottom-[24px] right-[24px] z-[50] flex flex-col gap-[8px] items-end">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-center gap-[10px] rounded-[12px] border border-[var(--border)] bg-white px-[16px] py-[12px] shadow-[var(--shadow-md)] max-w-[340px] animate-[toast-in_0.3s_ease-out_both]"
          style={{ animationDelay: `${toasts.indexOf(toast) * 0.06}s` }}
        >
          <span
            className={cn(
              "flex h-[7px] w-[7px] shrink-0 rounded-[50%]",
              toast.tone === "warn" ? "bg-[var(--accent)]" : "bg-[var(--green)]",
            )}
          />
          <span className="flex-1 text-[14px] text-[var(--ink)]">{toast.message}</span>
          <button
            onClick={() => onDismiss?.(toast.id)}
            className="text-[var(--muted)] hover:text-[var(--ink)] !transition-[color] !duration-[120ms]"
            aria-label="Dismiss notification"
          >
            <X size={15} />
          </button>
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// Checklist — interactive checklist with progress bar
// ─────────────────────────────────────────────
export function Checklist({ items = [], title }) {
  const [checked, setChecked] = useState(() =>
    items.reduce((acc, item) => {
      acc[item.id] = item.done || false;
      return acc;
    }, {}),
  );

  const toggle = (id) => setChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  const completed = Object.values(checked).filter(Boolean).length;
  const total = items.length;
  const progress = total > 0 ? (completed / total) * 100 : 0;

  return (
    <div className="rounded-[16px] border border-[var(--border)] bg-white p-[24px] shadow-sm">
      {title && (
        <div className="flex items-center justify-between mb-[16px]">
          <h3 className="text-[18px] font-semibold text-[var(--ink)]" style={{ fontFamily: 'var(--font-display)' }}>{title}</h3>
          <span className="text-[13px] font-medium text-[var(--muted)]">{completed}/{total}</span>
        </div>
      )}
      <div className="mb-[16px] h-[4px] rounded-full bg-[var(--surface-soft)] overflow-hidden">
        <div
          className="h-full rounded-full bg-[var(--green)] !transition-[width] !duration-[300ms] !ease-[ease]"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="flex flex-col gap-[2px]">
        {items.map((item) => (
          <button
            key={item.id}
            onClick={() => toggle(item.id)}
            className="flex items-center gap-[12px] rounded-[10px] px-[8px] py-[10px] text-left !transition-[background] !duration-[120ms] hover:bg-[var(--surface-soft)]"
          >
            <span
              className={cn(
                "flex h-[20px] w-[20px] shrink-0 items-center justify-center rounded-[6px] border !transition-[all] !duration-[150ms] !ease-[ease]",
                checked[item.id]
                  ? "bg-[var(--green)] border-[var(--green)] text-white"
                  : "border-[var(--border)] bg-white",
              )}
            >
              {checked[item.id] && <Check size={13} strokeWidth={3} />}
            </span>
            <span
              className={cn(
                "text-[14px] !transition-[color] !duration-[150ms]",
                checked[item.id] ? "text-[var(--muted)] line-through" : "text-[var(--ink)]",
              )}
            >
              {item.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Huddle — team presence avatars with hover reveal
// ─────────────────────────────────────────────
export function Huddle({ members = [], max = 4, title }) {
  const [hovered, setHovered] = useState(null);
  const visible = members.slice(0, max);
  const overflow = members.length - visible.length;

  return (
    <div className="rounded-[16px] border border-[var(--border)] bg-white p-[24px] shadow-sm">
      {title && (
        <h3 className="text-[15px] font-semibold text-[var(--ink)] mb-[16px]" style={{ fontFamily: 'var(--font-display)' }}>{title}</h3>
      )}
      <div className="flex items-center gap-[-10px]">
        {visible.map((member, i) => (
          <div
            key={member.name}
            onMouseEnter={() => setHovered(member.name)}
            onMouseLeave={() => setHovered(null)}
            className={cn(
              "relative !transition-[z-index,transform] !duration-[200ms] !ease-[ease]",
              hovered && hovered !== member.name && i !== visible.length - 1 && "z-0",
              hovered === member.name && "z-10",
            )}
            style={{ zIndex: hovered === member.name ? 20 : visible.length - i }}
          >
            <span
              className={cn(
                "flex h-[40px] w-[40px] items-center justify-center rounded-[50%] border-2 bg-[var(--green-light)] text-[13px] font-semibold text-[var(--green-dark)] !transition-[transform] !duration-[200ms] !ease-[ease] hover:scale-110",
                hovered === member.name ? "scale-110" : "",
              )}
            >
              {member.initials || member.name.split(" ").map((n) => n[0]).join("")}
            </span>
            {hovered === member.name && (
              <div className="absolute bottom-[48px] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-[8px] border border-[var(--border)] bg-white px-[10px] py-[6px] shadow-[var(--shadow-md)]">
                <span className="text-[12px] font-medium text-[var(--ink)]">{member.name}</span>
                <span className="text-[11px] text-[var(--muted)]"> · {member.status}</span>
              </div>
            )}
          </div>
        ))}
        {overflow > 0 && (
          <span className="flex h-[40px] min-w-[40px] items-center justify-center rounded-[50%] border-2 border-[var(--border)] bg-[var(--surface-soft)] text-[12px] font-semibold text-[var(--muted)]">
            +{overflow}
          </span>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// ContextMeter — usage meter with animated fill
// ─────────────────────────────────────────────
export function ContextMeter({ value = 0, max = 100, label, unit = "" }) {
  const [displayed, setDisplayed] = useState(0);
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          const start = performance.now();
          const duration = 800;
          const animate = (now) => {
            const elapsed = now - start;
            const t = Math.min(elapsed / duration, 1);
            setDisplayed(Math.round(value * (1 - Math.pow(1 - t, 3))));
            if (t < 1) requestAnimationFrame(animate);
          };
          requestAnimationFrame(animate);
          observer.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [value]);

  const pct = max > 0 ? (displayed / max) * 100 : 0;

  return (
    <div className="rounded-[16px] border border-[var(--border)] bg-white p-[24px] shadow-sm">
      <div className="flex items-center justify-between mb-[12px]">
        <span className="text-[14px] font-medium text-[var(--ink)]">{label}</span>
        <span className="text-[14px] font-semibold text-[var(--green)] tabular-nums">
          {displayed}{unit}<span className="text-[var(--muted)] font-normal">/{max}{unit}</span>
        </span>
      </div>
      <div className="h-[6px] rounded-full bg-[var(--surface-soft)] overflow-hidden">
        <div
          className="h-full rounded-full bg-[var(--green)]"
          style={{ width: `${pct}%`, transition: "width 0.8s cubic-bezier(0.4, 0, 0.2, 1)" }}
        />
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// StackedBars — activity chart with hover
// ─────────────────────────────────────────────
export function StackedBars({ data = [], label, height = 120 }) {
  const [hovered, setHovered] = useState(null);
  const max = Math.max(...data.map((d) => d.value), 1);

  return (
    <div className="rounded-[16px] border border-[var(--border)] bg-white p-[24px] shadow-sm">
      {label && (
        <h3 className="text-[15px] font-semibold text-[var(--ink)] mb-[16px]" style={{ fontFamily: 'var(--font-display)' }}>{label}</h3>
      )}
      <div className="flex items-end justify-between gap-[6px]" style={{ height }}>
        {data.map((d, i) => (
          <div
            key={i}
            onMouseEnter={() => setHovered(i)}
            onMouseLeave={() => setHovered(null)}
            className="flex flex-1 flex-col items-center justify-end gap-[6px]"
          >
            <div className="relative w-full flex items-end justify-center" style={{ height: height - 24 }}>
              {hovered === i && (
                <div className="absolute -top-[28px] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-[6px] border border-[var(--border)] bg-white px-[8px] py-[4px] shadow-[var(--shadow-md)]">
                  <span className="text-[12px] font-medium text-[var(--ink)]">{d.value}</span>
                </div>
              )}
              <div
                className={cn(
                  "w-full max-w-[28px] rounded-t-[6px] !transition-[all] !duration-[200ms] !ease-[ease]",
                  hovered === i
                    ? "bg-[var(--green)]"
                    : "bg-[var(--green-light)]",
                )}
                style={{
                  height: `${(d.value / max) * 100}%`,
                  minHeight: "4px",
                }}
              />
            </div>
            <span className="text-[11px] text-[var(--muted)]">{d.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
