import { cn } from "@/lib/utils";

import { formatDay } from "./format";
import type { HistoryStep } from "./history";

/** Các bước theo thời gian; chấm xanh lá là Liên chi đoàn, xanh dương là Đoàn trường, rỗng là chưa làm. */
export function DossierHistory({ steps }: { steps: HistoryStep[] }) {
  return (
    <section className="rounded-xl border px-6 py-5">
      <h2 className="font-bold">Lịch sử hồ sơ</h2>
      <ol className="mt-5 grid gap-y-6 sm:grid-cols-[repeat(auto-fill,minmax(12rem,1fr))]">
        {steps.map(({ actor, at, label }, index) => (
          <li key={index} className="relative pr-4 text-sm">
            {index < steps.length - 1 && (
              <span className="absolute top-1.5 left-0 hidden h-0.5 w-full bg-border sm:block" aria-hidden />
            )}
            <span
              className={cn(
                "relative block size-3.5 rounded-full",
                !at && "border-2 border-muted-foreground bg-background",
                at && (actor === "lcd" ? "bg-success" : "bg-info"),
              )}
              aria-hidden
            />
            <p className="mt-3 font-semibold text-muted-foreground">{at ? formatDay(at) : "Chưa gửi"}</p>
            <p className="mt-1">{label}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
