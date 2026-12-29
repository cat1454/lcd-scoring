import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const statusBadgeVariants = cva(
  "inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-[0.8125rem] font-semibold whitespace-nowrap",
  {
    variants: {
      tone: {
        success: "bg-success-soft text-success",
        info: "bg-info-soft text-info",
        warning: "bg-warning-soft text-warning",
        danger: "bg-danger-soft text-danger",
        neutral: "bg-muted text-muted-foreground",
      },
    },
  },
);

type Tone = NonNullable<VariantProps<typeof statusBadgeVariants>["tone"]>;

interface StatusBadgeProps extends React.ComponentProps<"span"> {
  tone: Tone;
  /** Luôn phải có chữ, để không chỉ dựa vào màu. */
  children: React.ReactNode;
}

/** Chỉ nhận sắc thái và chữ. Module tự đổi trạng thái nghiệp vụ sang sắc thái. */
export function StatusBadge({ tone, className, ...props }: StatusBadgeProps) {
  return <span className={cn(statusBadgeVariants({ tone }), className)} {...props} />;
}
