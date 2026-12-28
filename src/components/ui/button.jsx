import * as React from "react"
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

/**
 * The app's single button component.
 *
 * Variant sizes and colours reproduce exactly what `.primary`, `.secondary`
 * and `.danger` used to do in styles.css / workspace.css, so replacing
 * `<button className="primary">` with `<Button>` does not change how a page
 * looks. Height and radius live on the variant because that is how the old
 * classes were split (primary and secondary share a 42px/8px box, danger does
 * not); `size` is for the occasional exception.
 */
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap transition-all outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60 disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        /* Apple-style filled: solid green, no border, subtle hover darken */
        default:
          "min-h-[42px] px-5 py-[11px] text-sm font-medium rounded-card bg-primary text-primary-foreground hover:bg-brand-dark active:scale-[0.98]",
        /* Apple-style secondary: soft tinted surface, no border */
        secondary:
          "min-h-[42px] px-5 py-[11px] text-sm font-medium rounded-card bg-brand-soft text-[#354e37] hover:bg-[#e4ecdf] active:scale-[0.98]",
        /* danger — muted red, no border */
        destructive:
          "min-h-[42px] px-5 py-[11px] text-sm font-medium rounded-card bg-destructive text-white hover:opacity-90 active:scale-[0.98]",
        /* outline — thin border, transparent fill */
        outline:
          "min-h-[42px] px-5 py-[11px] text-sm font-medium rounded-card border border-line bg-transparent text-ink hover:bg-brand-soft active:scale-[0.98]",
        /* ghost — no background, just text */
        ghost:
          "min-h-[42px] px-4 py-[11px] text-sm font-medium rounded-card text-ink hover:bg-brand-soft active:scale-[0.98]",
        /* link — underline text */
        link:
          "px-0 text-sm font-medium text-primary underline underline-offset-4 hover:opacity-80",
      },
      size: {
        default: "",
        xs: "min-h-[30px] px-3 text-[13px]",
        sm: "min-h-[34px] px-3.5 text-[13px]",
        lg: "min-h-[48px] px-6 text-base",
        icon: "min-w-[38px] min-h-[38px] px-0 rounded-card",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

/**
 * The old stylesheet classes, kept on the element so contextual rules that
 * adjust a button inside a particular panel (`.home-create-actions > .primary`,
 * `.attention-item .secondary`, …) still apply. The base `.primary`/`.secondary`
 * rules were removed — the variants above now provide that styling.
 */
const LEGACY = { default: "primary", secondary: "secondary", destructive: "danger" };

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size }), LEGACY[variant], className)}
      {...props}
    />
  )
}

export { Button, buttonVariants }
