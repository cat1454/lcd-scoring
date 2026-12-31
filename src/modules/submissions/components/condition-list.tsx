import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { getDeclarationState, listConditions, sumMaxPoints } from "../completeness";
import { getEvidenceLabel } from "../evidence-labels";
import type { Condition, Criterion } from "../types";
import { DeclarationBadge } from "./declaration-badge";
import { EntryStatusBadge } from "./processing-badges";

export function ConditionList({ criterion }: { criterion: Criterion }) {
  const conditions = listConditions(criterion);

  return (
    <section aria-labelledby="tieu-chi-dang-xem" className="min-w-0">
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 id="tieu-chi-dang-xem" className="text-lg font-bold text-balance">
          Tiêu chí {criterion.number} · {criterion.title}
        </h2>
        <p className="shrink-0 text-sm text-muted-foreground">
          {sumMaxPoints(conditions)} điểm · {conditions.length} điều kiện
        </p>
      </div>
      {conditions.length === 0 ? (
        <p className="rounded-xl border border-dashed px-6 py-12 text-center text-sm text-muted-foreground">
          Tiêu chí này chưa có điều kiện.
        </p>
      ) : (
        <ul className="space-y-3">
          {conditions.map((condition) => (
            <ConditionRow key={condition.code} condition={condition} />
          ))}
        </ul>
      )}
      <p className="mt-3 text-sm text-muted-foreground">
        Điều kiện có nhãn “Đoàn trường tự chấm” thì LCĐ không cần kê khai.
      </p>
    </section>
  );
}

function ConditionRow({ condition }: { condition: Condition }) {
  const state = getDeclarationState(condition);

  return (
    <li className="flex items-center gap-4 rounded-xl border px-5 py-3.5">
      <div className="min-w-0 flex-1">
        <p className="text-[0.8125rem] font-semibold text-muted-foreground">
          Điều kiện {condition.number} · {condition.maxPoints} điểm
        </p>
        <p className="mt-0.5">{condition.title}</p>
        {state.status === "partial" && (
          <p className="mt-1 text-sm text-warning">
            Còn thiếu: {state.missingEvidence.map(getEvidenceLabel).join("; ")}
          </p>
        )}
      </div>
      <EntryStatusBadge status={condition.status} />
      <DeclarationBadge state={state} />
      {state.status !== "school_scored" && (
        <DeclareLink condition={condition} isNew={state.status === "missing"} />
      )}
    </li>
  );
}

function DeclareLink({ condition, isNew }: { condition: Condition; isNew: boolean }) {
  const isPrimary = isNew && !condition.closedReason;
  const text = isNew ? "Kê khai" : "Sửa";
  return (
    <Link
      href={{ pathname: "/lcd/ke-khai", query: { "dieu-kien": condition.code } }}
      className={cn(buttonVariants({ variant: isPrimary ? "default" : "ghost" }), "w-24", !isPrimary && "text-primary")}
    >
      {condition.closedReason ? "Xem" : text}
      <span className="sr-only"> điều kiện {condition.number}</span>
    </Link>
  );
}
