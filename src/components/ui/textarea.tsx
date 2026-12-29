import * as React from "react";

import { controlStyles } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea className={cn(controlStyles, "field-sizing-content min-h-20", className)} {...props} />
  );
}
