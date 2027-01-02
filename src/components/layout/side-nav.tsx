"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { findActiveItem, groupNavigation, type Role } from "@/config/navigation";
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
    <nav aria-label="Menu chính" className="flex flex-col gap-5">
      {groupNavigation(role).map(({ group, items }) => (
        <div key={group}>
          <p className="mb-1.5 px-3 text-[0.6875rem] font-semibold tracking-wider text-muted-foreground uppercase">
            {group}
          </p>
          <ul className="flex flex-col gap-0.5">
            {items.map((item) => {
              const isActive = item === active;
              const count = counts[item.href] ?? 0;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex h-10 items-center gap-3 rounded-lg px-3 text-sm text-foreground/80 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring",
                      isActive && "bg-primary-soft font-semibold text-primary-strong hover:bg-primary-soft",
                    )}
                  >
                    <item.icon
                      className={cn("size-[1.125rem] shrink-0", isActive ? "text-primary" : "text-muted-foreground")}
                      aria-hidden
                    />
                    {item.label}
                    {count > 0 && (
                      <span className="ml-auto rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">
                        {count}
                        <span className="sr-only"> mục cần xử lý</span>
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
