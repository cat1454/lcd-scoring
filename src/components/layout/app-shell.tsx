import { CalendarDays, LogOut } from "lucide-react";
import type { ReactNode } from "react";

import { MobileNav } from "@/components/layout/mobile-nav";
import { PageTrail } from "@/components/layout/page-trail";
import { SideNav, type NavCounts } from "@/components/layout/side-nav";
import { StepCard, StepLine } from "@/components/layout/step-bar";
import { UnitLogo } from "@/components/layout/unit-logo";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { Role } from "@/config/navigation";

const ROLE_LABELS: Record<Role, string> = {
  "doan-truong": "Tài khoản dùng chung",
  lcd: "Tài khoản Liên chi đoàn",
};

interface AppShellProps {
  role: Role;
  accountName: string;
  /** LCĐ của tài khoản; Đoàn trường thì để trống. */
  unitId?: string;
  /** Năm học, mới nhất đứng đầu; chưa có năm nào thì không hiện ô chọn. */
  years: string[];
  /** Bước đang làm trong 5 bước, đếm từ 1. */
  currentStep: number;
  /** Server action đăng xuất, do trang truyền vào để khung không phụ thuộc module. */
  signOutAction: () => Promise<void>;
  navCounts?: NavCounts;
  children: ReactNode;
}

/**
 * Khung chung của hai vai trò: menu trắng bên trái, nội dung nổi trên nền xanh nhạt.
 * Dưới màn `md` menu thu vào ngăn kéo, mở bằng nút trên thanh đầu trang (xem MobileNav).
 */
export function AppShell({ role, accountName, unitId, years, currentStep, signOutAction, navCounts, children }: AppShellProps) {
  return (
    <div className="flex flex-1 flex-col bg-canvas md:flex-row">
      <a
        data-menu-background=""
        href="#noi-dung"
        className="sr-only rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:outline-2 focus:outline-offset-2 focus:outline-ring"
      >
        Bỏ qua menu, tới nội dung chính
      </a>
      <MobileNav
        role={role}
        logo={<UnitLogo unitId="dhbk" className="size-8" />}
        stepLine={<StepLine currentStep={currentStep} viewerRole={role} />}
      >
        <div className="flex items-center gap-2.5 px-1.5 max-md:pr-11">
          <UnitLogo unitId="dhbk" className="size-9" />
          <div className="min-w-0 leading-tight">
            <p className="font-bold">Chấm điểm thi đua</p>
            <p className="text-xs text-muted-foreground">Đoàn trường Đại học Bách khoa</p>
          </div>
        </div>
        {years.length > 0 && (
          <div className="relative">
            <CalendarDays className="pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <NativeSelect name="nam-hoc" aria-label="Năm học" defaultValue={years[0]} className="h-9 bg-muted pl-9 text-sm">
              {years.map((year) => (
                <NativeSelectOption key={year} value={year}>
                  Năm học {year}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
        )}
        <SideNav role={role} counts={navCounts} />
        <div className="mt-auto flex flex-col gap-3">
          <StepCard currentStep={currentStep} viewerRole={role} />
          <div className="flex items-center gap-2.5 rounded-lg bg-muted p-2.5">
            <UnitLogo unitId={unitId ?? "doan-truong"} className="size-9" />
            <div className="min-w-0 flex-1 leading-tight">
              <p className="line-clamp-2 text-sm font-semibold" title={accountName}>
                {accountName}
              </p>
              <p className="text-xs text-muted-foreground">{ROLE_LABELS[role]}</p>
            </div>
            <form action={signOutAction}>
              <button
                type="submit"
                aria-label="Đăng xuất"
                title="Đăng xuất"
                className="flex size-9 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                <LogOut className="size-[1.125rem]" aria-hidden />
              </button>
            </form>
          </div>
        </div>
      </MobileNav>
      <main data-menu-background="" id="noi-dung" tabIndex={-1} className="min-w-0 flex-1 px-4 py-6 outline-none md:px-8">
        <PageTrail role={role} />
        {children}
      </main>
    </div>
  );
}
