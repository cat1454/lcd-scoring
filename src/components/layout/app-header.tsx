import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { Role } from "@/config/navigation";

const ROLE_LABELS: Record<Role, string> = {
  "doan-truong": "Đoàn trường",
  lcd: "Tài khoản LCĐ",
};

interface AppHeaderProps {
  role: Role;
  accountName: string;
  years: string[];
}

export function AppHeader({ role, accountName, years }: AppHeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b px-4 py-3 md:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden
          className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground"
        >
          Đ
        </span>
        <div className="min-w-0 leading-tight">
          <p className="font-semibold">Chấm điểm thi đua LCĐ</p>
          <p className="text-xs text-muted-foreground">Đoàn trường ĐH Bách khoa – ĐHĐN</p>
        </div>
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-3">
        <NativeSelect
          name="nam-hoc"
          aria-label="Năm học"
          defaultValue={years[0]}
          className="h-9 rounded-full border-border bg-muted py-1 pl-4"
        >
          {years.map((year) => (
            <NativeSelectOption key={year} value={year}>
              Năm học {year}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-semibold text-primary"
          >
            {accountName.charAt(0)}
          </span>
          <div className="min-w-0 leading-tight">
            <p className="max-w-56 truncate text-sm font-semibold" title={accountName}>
              {accountName}
            </p>
            <p className="text-xs text-muted-foreground">{ROLE_LABELS[role]}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
