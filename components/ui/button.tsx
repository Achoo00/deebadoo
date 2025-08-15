import type * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] will-change-transform transform-gpu",
  {
    variants: {
      variant: {
        default:
          "cyberpunk-button bg-primary/20 border border-primary text-primary hover:bg-primary hover:text-primary-foreground shadow-[0_0_10px_rgba(0,188,212,0.3)] hover:shadow-[0_0_20px_rgba(0,188,212,0.6)] hover:animate-pulse",
        destructive:
          "bg-destructive/20 border border-destructive text-destructive hover:bg-destructive hover:text-white shadow-[0_0_10px_rgba(255,0,64,0.3)] hover:shadow-[0_0_20px_rgba(255,0,64,0.6)]",
        outline:
          "border border-primary/30 bg-card/50 backdrop-blur-sm text-primary hover:bg-primary/10 hover:border-primary/60 shadow-[0_0_5px_rgba(0,188,212,0.2)] hover:shadow-[0_0_15px_rgba(0,188,212,0.4)]",
        secondary:
          "bg-accent/20 border border-accent text-accent hover:bg-accent hover:text-accent-foreground shadow-[0_0_10px_rgba(213,0,109,0.3)] hover:shadow-[0_0_20px_rgba(213,0,109,0.6)]",
        ghost: "text-primary hover:bg-primary/10 hover:text-primary border border-transparent hover:border-primary/30",
        link: "text-primary underline-offset-4 hover:underline hover:text-accent transition-colors",
      },
      size: {
        default: "h-9 px-4 py-2 has-[>svg]:px-3",
        sm: "h-8 rounded-md gap-1.5 px-3 has-[>svg]:px-2.5",
        lg: "h-12 rounded-md px-6 has-[>svg]:px-4 text-base",
        icon: "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : "button"

  return <Comp data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />
}

export { Button, buttonVariants }
