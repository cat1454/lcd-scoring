import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { cn } from "@/lib/utils";

import { type DeclarationState, getDeclarationState, listConditions, sumMaxPoints } from "../completeness";
import { type Condition, type Criterion, EVIDENCE_LABELS } from "../types";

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
        <p className="mt-0.5 line-clamp-2" title={condition.title}>
          {condition.title}
        </p>
        {state.status === "partial" && (
          <p className="mt-1 text-sm text-warning">
            Còn thiếu: {state.missingEvidence.map((code) => EVIDENCE_LABELS[code]).join("; ")}
          </p>
        )}
      </div>
      <DeclarationBadge state={state} />
      {state.status !== "school_scored" && (
        <DeclareLink condition={condition} isNew={state.status === "missing"} />
      )}
    </li>
  );
}

function DeclarationBadge({ state }: { state: DeclarationState }) {
  switch (state.status) {
    case "school_scored":
      return <StatusBadge tone="neutral">Đoàn trường tự chấm</StatusBadge>;
    case "missing":
      return <StatusBadge tone="warning">Chưa có</StatusBadge>;
    case "partial":
      return <StatusBadge tone="warning">Còn thiếu</StatusBadge>;
    case "complete":
      return <StatusBadge tone="success">Đã có · {describeComplete(state)}</StatusBadge>;
  }
}

function describeComplete(state: Extract<DeclarationState, { status: "complete" }>): string {
  switch (state.basis) {
    case "links":
      return `${state.count} link`;
    case "activities":
      return `${state.count} hoạt động`;
    case "no_evidence_needed":
      return "không cần minh chứng";
  }
}

function DeclareLink({ condition, isNew }: { condition: Condition; isNew: boolean }) {
  return (
    <Link
      href={{ pathname: "/lcd/ke-khai", query: { "dieu-kien": condition.code } }}
      className={cn(buttonVariants({ variant: isNew ? "default" : "ghost" }), "w-24", !isNew && "text-primary")}
    >
      {isNew ? "Kê khai" : "Sửa"}
      <span className="sr-only"> điều kiện {condition.number}</span>
    </Link>
  );
}
