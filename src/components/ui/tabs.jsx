import * as React from "react";
import { Tabs as TabsPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

/**
 * shadcn-style tabs on Radix. Radix supplies the ARIA this app was
 * missing: role="tablist" / "tab" / "tabpanel", aria-selected and
 * roving-focus arrow-key navigation.
 *
 * The list/trigger boxes live here as default utilities (migrated from
 * the legacy `.tabs` rules in styles.css, Phase 3D), so pages just pass
 * `value` — the active trigger is styled from Radix's own
 * `data-state="active"` instead of a hand-applied `active` class.
 * `className` still passes through (tailwind-merge lets pages override).
 */
const Tabs = TabsPrimitive.Root;

const TabsList = React.forwardRef(function TabsList({ className, ...props }, ref) {
  return (
    <TabsPrimitive.List
      ref={ref}
      className={cn("flex gap-[24px] border-b border-line mb-[24px] pb-0", className)}
      {...props}
    />
  );
});

const TabsTrigger = React.forwardRef(function TabsTrigger({ className, ...props }, ref) {
  return (
    <TabsPrimitive.Trigger
      ref={ref}
      className={cn(
        "px-[2px] pt-[4px] pb-[14px] text-muted-foreground text-[15px] border-b-2 border-b-transparent flex items-center gap-[8px] data-[state=active]:border-b-brand data-[state=active]:text-brand data-[state=active]:font-semibold",
        className,
      )}
      {...props}
    />
  );
});

const TabsContent = React.forwardRef(function TabsContent({ className, ...props }, ref) {
  return <TabsPrimitive.Content ref={ref} className={cn("", className)} {...props} />;
});

export { Tabs, TabsList, TabsTrigger, TabsContent };
