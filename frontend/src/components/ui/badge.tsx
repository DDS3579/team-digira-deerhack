import * as React from "react"
import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "group/badge inline-flex h-6 w-fit shrink-0 items-center justify-center gap-1.5 overflow-hidden rounded-full border border-transparent px-2.5 py-0.5 text-xs font-medium whitespace-nowrap transition-all focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none [&>svg]:size-3.5!",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground [a]:hover:bg-primary/80",
        secondary:
          "bg-secondary text-secondary-foreground [a]:hover:bg-secondary/80",
        destructive:
          "border-status-danger-border bg-status-danger-soft text-status-danger-foreground [a]:hover:bg-status-danger-soft/80",
        outline:
          "border-border bg-card text-foreground [a]:hover:bg-muted [a]:hover:text-muted-foreground",
        ghost:
          "hover:bg-muted hover:text-muted-foreground dark:hover:bg-muted/50",
        link: "text-primary underline-offset-4 hover:underline",
        ok: "border-status-ok-border bg-status-ok-soft text-status-ok-foreground",
        warn: "border-status-warn-border bg-status-warn-soft text-status-warn-foreground",
        danger: "border-status-danger-border bg-status-danger-soft text-status-danger-foreground",
        info: "border-status-info-border bg-status-info-soft text-status-info-foreground",
        neutral: "border-status-neutral-border bg-status-neutral-soft text-status-neutral-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

const DOT_COLOR_MAP: Record<NonNullable<VariantProps<typeof badgeVariants>["variant"]>, string> = {
  default: "bg-primary-foreground",
  secondary: "bg-secondary-foreground",
  destructive: "bg-status-danger",
  outline: "bg-foreground/60",
  ghost: "bg-foreground/60",
  link: "bg-primary",
  ok: "bg-status-ok",
  warn: "bg-status-warn",
  danger: "bg-status-danger",
  info: "bg-status-info",
  neutral: "bg-status-neutral",
}

function Badge({
  className,
  variant = "default",
  dot = false,
  pulseDot = false,
  children,
  render,
  ...props
}: useRender.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & {
    dot?: boolean
    pulseDot?: boolean
  }) {
  const dotColor = DOT_COLOR_MAP[variant ?? "default"]
  const content = dot ? (
    <>
      <span className="relative flex size-2 shrink-0" aria-hidden="true">
        {pulseDot && (
          <span
            className={cn(
              "absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 motion-reduce:animate-none",
              dotColor
            )}
          />
        )}
        <span className={cn("relative inline-flex size-2 rounded-full", dotColor)} />
      </span>
      {children}
    </>
  ) : (
    children
  )

  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cn(badgeVariants({ variant }), className),
        children: content,
      },
      props
    ),
    render,
    state: {
      slot: "badge",
      variant,
    },
  })
}

export { Badge, badgeVariants }
