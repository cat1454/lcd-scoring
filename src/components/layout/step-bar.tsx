import { Check } from "lucide-react";

import type { Role } from "@/config/navigation";
import { cn } from "@/lib/utils";

export const STEPS: { label: string; role: Role }[] = [
  { label: "Chốt thang điểm", role: "doan-truong" },
  { label: "Tổng hợp minh chứng", role: "lcd" },
  { label: "Tự chấm và gửi", role: "lcd" },
  { label: "Thẩm định, chấm điểm", role: "doan-truong" },
  { label: "Công bố xếp loại", role: "doan-truong" },
];

const ROLE_NAMES: Record<Role, string> = { "doan-truong": "Đoàn trường", lcd: "Liên chi đoàn" };

/** Thanh 5 bước. Màu theo bên thực hiện bước đó, không theo người đang xem. */
export function StepBar({ currentStep }: { currentStep: number }) {
  return (
    <ol aria-label="Các bước chấm điểm" className="mb-6 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-5">
      {STEPS.map(({ label, role }, index) => {
        const step = index + 1;
        const isDone = step < currentStep;
        const isCurrent = step === currentStep;
        return (
          <li
            key={label}
            data-role={role}
            aria-current={isCurrent ? "step" : undefined}
            className={cn(
              "flex items-center gap-2 rounded-xl border px-2.5 py-2.5",
              isCurrent && "border-primary bg-primary-soft ring-1 ring-primary",
            )}
          >
            <span
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold",
                isDone || isCurrent
                  ? "border-primary bg-primary text-primary-foreground"
                  : "text-muted-foreground",
              )}
            >
              {isDone ? <Check className="size-4" aria-hidden /> : step}
            </span>
            <div className="min-w-0 leading-tight">
              <p
                className={cn(
                  "text-[0.8125rem] font-semibold",
                  !isDone && !isCurrent && "text-muted-foreground",
                )}
              >
                {label}
                {isDone && <span className="sr-only"> (đã xong)</span>}
              </p>
              <p className="text-xs text-primary">{ROLE_NAMES[role]}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
