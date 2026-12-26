import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

const buttonVariants = cva(
  "key group/button inline-flex shrink-0 items-center justify-center gap-2 rounded-lg font-semibold whitespace-nowrap select-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[1.15em]",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground [--key-edge:var(--brand-deep)] hover:bg-[#00669a]",
        action: "bg-action text-on-action [--key-edge:var(--sol-edge)] hover:bg-action-hover",
        navy: "bg-navy text-white [--key-edge:#061626] hover:bg-navy-soft",
        outline: "border border-input bg-white text-foreground [--key-edge:#dbe3ea] hover:bg-muted aria-expanded:bg-muted",
        light: "bg-white text-navy [--key-edge:#b9cad9] hover:bg-brand-tint",
        secondary: "bg-secondary text-secondary-foreground [--key-edge:#cbd5de] hover:bg-[#dde4ea]",
        ghost: "shadow-none hover:bg-muted aria-expanded:bg-muted",
        "ghost-dark": "border border-white/70 text-white shadow-none hover:bg-white/10 aria-expanded:bg-white/10",
        destructive: "bg-destructive text-white [--key-edge:#7a1710] hover:bg-[#9c1e14]",
        link: "h-auto! px-0! text-brand-strong shadow-none underline decoration-2 underline-offset-4 hover:text-brand-deep",
      },
      size: {
        default: "h-11 px-5 text-base",
        xs: "h-8 rounded-md px-2.5 text-sm",
        sm: "h-11 px-4 text-[0.9375rem]",
        lg: "h-14 px-6 text-[1.0625rem]",
        icon: "size-11",
        "icon-xs": "size-8",
        "icon-sm": "size-11",
        "icon-lg": "size-14",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
