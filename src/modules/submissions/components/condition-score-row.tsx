import { useId } from "react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import { cn } from "@/lib/utils";

import { getDeclarationState, isUnclaimedBonus } from "../completeness";
import { getItemHeading, getItemLabel } from "../item-label";
import { isScorable } from "../self-scoring";
import type { Condition } from "../types";
import { DeclarationBadge } from "./declaration-badge";
import { EntryStatusBadge } from "./processing-badges";

interface ConditionScoreRowProps {
  condition: Condition;
  score: string;
  error?: string;
  onScoreChange: (score: string) => void;
}

export function ConditionScoreRow({ condition, score, error, onScoreChange }: ConditionScoreRowProps) {
  const canScore = isScorable(condition);
  const state = getDeclarationState(condition);
  const isUnclaimed = isUnclaimedBonus(condition);
  const { title, maxPoints, requiresDeclaration, scoringRuleText, closedReason, submittedScore } = condition;
  const hasContent = state.status === "complete" && condition.kind === "bonus";

  return (
    <li className="flex items-start gap-6 rounded-xl border bg-background px-5 py-3.5">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="text-[0.8125rem] font-semibold text-muted-foreground">{getItemHeading(condition)}</p>
          {isUnclaimed ? <StatusBadge tone="neutral">Chưa kê khai</StatusBadge> : <DeclarationBadge state={state} />}
          <EntryStatusBadge status={condition.status} />
          {/* Điều kiện sửa ở màn Bộ tiêu chí; mục thưởng không có ở đó nên mở từ đây. */}
          {hasContent && <DeclareLink condition={condition} text={closedReason ? "Xem" : "Sửa"} />}
        </div>
        <p className="mt-1">{title}</p>
        {canScore && scoringRuleText && (
          <p className="mt-2 whitespace-pre-line text-muted-foreground">{scoringRuleText}</p>
        )}
        {requiresDeclaration && !canScore && submittedScore === undefined && (
          <LockedNote condition={condition} isUnclaimed={isUnclaimed} />
        )}
      </div>
      {canScore ? (
        <ScoreField label={getItemLabel(condition)} maxPoints={maxPoints} score={score} error={error} onScoreChange={onScoreChange} />
      ) : (
        <p className="shrink-0 text-muted-foreground">
          {requiresDeclaration ? (
            <>
              <span className="font-bold text-foreground">{submittedScore ?? 0}</span> / {maxPoints}
            </>
          ) : (
            `Tối đa ${maxPoints} điểm`
          )}
        </p>
      )}
    </li>
  );
}

/** Thiếu minh chứng thì khóa ở 0 điểm, bổ sung ở màn Kê khai; hết hạn thì chỉ báo lý do. */
function LockedNote({ condition, isUnclaimed }: { condition: Condition; isUnclaimed: boolean }) {
  if (condition.closedReason) return <p className="mt-2 text-muted-foreground">{condition.closedReason}</p>;
  return (
    <p className={cn("mt-2 flex flex-wrap items-center gap-x-2", isUnclaimed ? "text-muted-foreground" : "text-warning")}>
      {isUnclaimed ? "Có thành tích thì kê khai để tính điểm." : "Chưa đủ minh chứng nên tính 0 điểm."}
      <DeclareLink condition={condition} text="Kê khai" />
    </p>
  );
}

function DeclareLink({ condition, text }: { condition: Condition; text: string }) {
  return (
    <Link
      href={{ pathname: "/lcd/ke-khai", query: { "dieu-kien": condition.code } }}
      className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "text-primary")}
    >
      {text}
      <span className="sr-only"> {getItemLabel(condition)}</span>
    </Link>
  );
}

interface ScoreFieldProps extends Omit<ConditionScoreRowProps, "condition"> {
  label: string;
  maxPoints: number;
}

export function ScoreField({ label, maxPoints, score, error, onScoreChange }: ScoreFieldProps) {
  const inputId = useId();
  const errorId = useId();
  return (
    <div className="w-40 shrink-0">
      <div className="flex items-center justify-end gap-2">
        <label htmlFor={inputId} className="sr-only">
          Điểm tự chấm {label}, tối đa {maxPoints}
        </label>
        <Input
          id={inputId}
          inputMode="numeric"
          autoComplete="off"
          value={score}
          onChange={(event) => onScoreChange(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error && errorId}
          className="w-20 text-center font-semibold"
        />
        <span aria-hidden className="w-8 text-right text-muted-foreground">
          / {maxPoints}
        </span>
      </div>
      <FieldError id={errorId} className="mt-1.5 text-right">
        {error}
      </FieldError>
    </div>
  );
}
