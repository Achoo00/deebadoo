import type * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] will-change-transform transform-gpu",
  {
    variants: {
      variant: {
        default:
          "bg-black border border-neutral-800 text-neutral-300 hover:bg-neutral-900 hover:text-white",
        destructive:
          "bg-black border border-destructive/40 text-destructive hover:bg-destructive/10",
        outline:
          "bg-black border border-neutral-800 text-neutral-300 hover:bg-neutral-900",
        secondary:
          "bg-black border border-accent/40 text-accent hover:bg-accent/10",
        ghost: "bg-transparent text-neutral-300 hover:bg-neutral-900",
        link: "text-primary underline-offset-4 hover:underline hover:text-accent transition-colors",
      },
      size: {
        default: "h-9 px-4 py-2 has-[>svg]:px-3",
        sm: "h-9 rounded-xl gap-1.5 px-4 has-[>svg]:px-2.5",
        lg: "h-12 rounded-xl px-6 has-[>svg]:px-4 text-base",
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
