import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-semibold whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-55 aria-disabled:pointer-events-none aria-disabled:opacity-55 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-electric",
        electric: "bg-electric text-white hover:bg-[#0f46c4]",
        outline: "border border-input bg-background text-foreground hover:border-navy/50 hover:bg-surface",
        inverse: "border border-white/35 text-white hover:border-white hover:bg-white/10",
        secondary: "bg-secondary text-secondary-foreground hover:bg-[#dbe5f5]",
        ghost: "text-foreground hover:bg-accent",
        destructive: "bg-destructive text-white hover:bg-[#a01d24]",
        link: "h-auto! px-0! text-electric underline-offset-4 hover:underline",
      },
      size: { default: "h-10 px-4", sm: "h-9 px-3 text-[0.8125rem]", lg: "h-12 px-6 text-[0.9375rem]", icon: "size-10", "icon-sm": "size-9" },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export function Button({ className, variant, size, asChild = false, ...props }:
  React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button";
  return <Comp data-slot="button" className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
