import * as React from "react";

import { cn } from "@/lib/utils";

export function FieldGroup({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex w-full flex-col gap-6", className)} {...props} />;
}

/**
 * Bọc một ô nhập cùng nhãn, gợi ý và lỗi.
 * Ô nhập phải có `id` trùng `htmlFor` của FieldLabel; khi có lỗi thì đặt `aria-invalid`
 * và trỏ `aria-describedby` tới `id` của FieldError.
 */
export function Field({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex w-full flex-col gap-2", className)} {...props} />;
}

export function FieldLabel({ className, ...props }: React.ComponentProps<"label">) {
  return <label className={cn("w-fit text-sm font-medium", className)} {...props} />;
}

export function FieldDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn("text-sm text-muted-foreground", className)} {...props} />;
}

export function FieldError({ className, children, ...props }: React.ComponentProps<"p">) {
  if (!children) return null;
  return (
    <p role="alert" className={cn("text-sm text-danger", className)} {...props}>
      {children}
    </p>
  );
}
