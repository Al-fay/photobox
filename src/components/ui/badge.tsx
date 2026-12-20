import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border-2 border-foreground/80 px-3 py-0.5 text-sm font-bold",
  {
    variants: {
      variant: {
        free: "bg-sticker-mint text-sticker-foreground",
        premium: "bg-sticker-sun text-foreground",
        soon: "bg-sticker-sky text-foreground",
        neutral: "bg-muted text-foreground",
      },
    },
    defaultVariants: { variant: "neutral" },
  },
);

function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
