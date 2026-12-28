"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { findActiveItem, NAVIGATION, type Role } from "@/config/navigation";
import { cn } from "@/lib/utils";

/** Số việc cần xử lý của từng mục, theo `href`. */
export type NavCounts = Record<string, number>;

interface SideNavProps {
  role: Role;
  counts?: NavCounts;
}

export function SideNav({ role, counts = {} }: SideNavProps) {
  const active = findActiveItem(role, usePathname());

  return (
    <nav aria-label="Menu chính" className="border-b bg-muted md:w-56 md:shrink-0 md:border-r md:border-b-0">
      <ul className="flex gap-1.5 overflow-x-auto p-3 md:flex-col md:py-6">
        {NAVIGATION[role].map((item) => {
          const isActive = item === active;
          const count = counts[item.href] ?? 0;
          return (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "relative flex h-10 items-center gap-3 rounded-lg border border-transparent px-4 text-sm whitespace-nowrap text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
                  isActive &&
                    "border-border bg-background font-semibold text-foreground before:absolute before:inset-y-2.5 before:left-0 before:w-0.75 before:rounded-full before:bg-primary",
                )}
              >
                <item.icon className={cn("size-4 shrink-0", isActive && "text-primary")} aria-hidden />
                {item.label}
                {count > 0 && (
                  <span className="ml-auto rounded-full bg-danger px-2 py-0.5 text-xs font-semibold text-white">
                    {count}
                    <span className="sr-only"> mục cần xử lý</span>
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
