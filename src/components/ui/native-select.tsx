import * as React from "react";
import { ChevronDown } from "lucide-react";

import { controlStyles } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function NativeSelect({ className, ...props }: React.ComponentProps<"select">) {
  return (
    <div className="relative">
      <select className={cn(controlStyles, "h-10 appearance-none pr-9", className)} {...props} />
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
    </div>
  );
}

export function NativeSelectOption({ className, ...props }: React.ComponentProps<"option">) {
  return <option className={cn("bg-[Canvas] text-[CanvasText]", className)} {...props} />;
}
