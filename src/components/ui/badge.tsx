import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex w-fit shrink-0 items-center gap-1.5 rounded-sm px-2 py-0.5 text-xs font-semibold whitespace-nowrap", {
  variants: {
    tone: {
      neutral: "bg-[#e9edf3] text-[#3f4b5e]",
      navy: "bg-navy text-white",
      blue: "bg-[#e3ecfe] text-[#1043b8]",
      cyan: "bg-[#dcf3f8] text-[#07596b]",
      green: "bg-[#e0f3ea] text-[#0f5c3b]",
      amber: "bg-[#fcefd8] text-[#7a4600]",
      red: "bg-[#fbe5e6] text-[#a01d24]",
    },
  },
  defaultVariants: { tone: "neutral" },
});
export type BadgeTone = NonNullable<VariantProps<typeof badgeVariants>["tone"]>;

export function Badge({ className, tone, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span data-slot="badge" className={cn(badgeVariants({ tone }), className)} {...props} />;
}
