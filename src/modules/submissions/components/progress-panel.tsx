import Link from "next/link";

import { cn } from "@/lib/utils";

import { countProgress, listConditions, type Progress } from "../completeness";
import type { DossierStatus } from "../dossier-status";
import type { Criterion } from "../types";
import { DossierStatusLine } from "./processing-badges";

interface ProgressPanelProps {
  status: DossierStatus;
  progress: Progress;
  criteria: Criterion[];
  selectedCode: string;
}

export function ProgressPanel({ status, progress, criteria, selectedCode }: ProgressPanelProps) {
  const { completed, total } = progress;
  const percent = total === 0 ? 0 : (completed / total) * 100;

  return (
    <div className="rounded-xl border p-3">
      <div className="px-2 pt-2 pb-4">
        <DossierStatusLine status={status} />
        <p className="mt-3 text-sm text-muted-foreground">Đã kê khai đủ</p>
        <p className="text-muted-foreground">
          <span className="text-2xl font-bold text-foreground">{completed}</span> / {total} điều kiện
        </p>
        <div aria-hidden className="mt-2 h-2 overflow-hidden rounded-full bg-border">
          <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
        </div>
      </div>
      <nav aria-label="Tiêu chí">
        <ul className="space-y-1">
          {criteria.map((criterion) => (
            <li key={criterion.code}>
              <CriterionLink criterion={criterion} isSelected={criterion.code === selectedCode} />
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

function CriterionLink({ criterion, isSelected }: { criterion: Criterion; isSelected: boolean }) {
  const { completed, total } = countProgress(listConditions(criterion));

  return (
    <Link
      href={{ pathname: "/lcd", query: { "tieu-chi": criterion.code } }}
      scroll={false}
      aria-current={isSelected ? "true" : undefined}
      className={cn(
        "block rounded-lg px-3 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring",
        isSelected ? "bg-primary-soft" : "hover:bg-muted",
      )}
    >
      <span className="flex justify-between gap-2 font-semibold">
        <span className={cn(isSelected && "text-primary")}>Tiêu chí {criterion.number}</span>
        {/* Tiêu chí toàn điều kiện Đoàn trường tự chấm thì LCĐ không có gì để đếm. */}
        {total > 0 && (
          <span className="text-muted-foreground">
            <span className="sr-only">, đã kê khai đủ </span>
            {completed}/{total}
          </span>
        )}
      </span>
      <span className="mt-0.5 line-clamp-2 text-muted-foreground" title={criterion.title}>
        {criterion.title}
      </span>
    </Link>
  );
}
