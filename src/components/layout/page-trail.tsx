"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { findActiveItem, type Role } from "@/config/navigation";

/** Đường dẫn đầu trang: nhóm menu, rồi mục đang mở; trang con thì mục đó bấm được để quay lại. */
export function PageTrail({ role }: { role: Role }) {
  const pathname = usePathname();
  const active = findActiveItem(role, pathname);
  if (!active) return null;
  const isChildPage = pathname !== active.href;

  return (
    <nav aria-label="Vị trí trang" className="mb-5 flex items-center gap-1.5 text-sm text-muted-foreground">
      <span>{active.group}</span>
      <ChevronRight className="size-3.5" aria-hidden />
      {isChildPage ? (
        <Link href={active.href} className="rounded hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
          {active.label}
        </Link>
      ) : (
        <span aria-current="page" className="font-semibold text-foreground">
          {active.label}
        </span>
      )}
    </nav>
  );
}
