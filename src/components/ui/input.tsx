import * as React from "react";

import { cn } from "@/lib/utils";

/** Dùng chung cho Input, Textarea và NativeSelect. */
export const controlStyles =
  "w-full min-w-0 rounded-lg border border-input bg-background px-3 py-2 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger md:text-sm";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <input className={cn(controlStyles, "h-10", className)} {...props} />;
}
