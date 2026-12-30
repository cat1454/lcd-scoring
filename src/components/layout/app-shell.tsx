import type { ReactNode } from "react";

import { AppHeader } from "@/components/layout/app-header";
import { SideNav, type NavCounts } from "@/components/layout/side-nav";
import type { Role } from "@/config/navigation";

interface AppShellProps {
  role: Role;
  accountName: string;
  /** LCĐ của tài khoản; Đoàn trường thì để trống. */
  unitId?: string;
  /** Năm học, mới nhất đứng đầu. */
  years: string[];
  navCounts?: NavCounts;
  children: ReactNode;
}

/** Khung chung của hai vai trò. `data-role` quyết định màu, xem globals.css. */
export function AppShell({ role, accountName, unitId, years, navCounts, children }: AppShellProps) {
  return (
    <div data-role={role} className="flex flex-1 flex-col">
      <a
        href="#noi-dung"
        className="sr-only rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-10 focus:px-4 focus:py-2 focus:outline-2 focus:outline-offset-2 focus:outline-ring"
      >
        Bỏ qua menu, tới nội dung chính
      </a>
      <AppHeader role={role} accountName={accountName} unitId={unitId} years={years} />
      <div className="flex flex-1 flex-col md:flex-row">
        <SideNav role={role} counts={navCounts} />
        <main id="noi-dung" tabIndex={-1} className="min-w-0 flex-1 px-4 py-6 outline-none md:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
