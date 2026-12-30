import { useId } from "react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import { getDeclarationState } from "../completeness";
import { isScorable } from "../self-scoring";
import type { Condition } from "../types";
import { DeclarationBadge } from "./declaration-badge";

interface ConditionScoreRowProps {
  condition: Condition;
  score: string;
  error?: string;
  onScoreChange: (score: string) => void;
}

export function ConditionScoreRow({ condition, score, error, onScoreChange }: ConditionScoreRowProps) {
  const canScore = isScorable(condition);
  const { number, title, maxPoints, requiresDeclaration, scoringRuleText } = condition;

  return (
    <li className="flex items-start gap-6 rounded-xl border bg-background px-5 py-3.5">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="text-[0.8125rem] font-semibold text-muted-foreground">Điều kiện {number}</p>
          <DeclarationBadge state={getDeclarationState(condition)} />
        </div>
        <p className="mt-1">{title}</p>
        {canScore && scoringRuleText && (
          <p className="mt-2 whitespace-pre-line text-muted-foreground">{scoringRuleText}</p>
        )}
        {requiresDeclaration && !canScore && <LockedNote condition={condition} />}
      </div>
      {canScore ? (
        <ScoreField number={number} maxPoints={maxPoints} score={score} error={error} onScoreChange={onScoreChange} />
      ) : (
        <p className="shrink-0 text-muted-foreground">
          {requiresDeclaration ? (
            <>
              <span className="font-bold text-foreground">0</span> / {maxPoints}
            </>
          ) : (
            `Tối đa ${maxPoints} điểm`
          )}
        </p>
      )}
    </li>
  );
}

/** Thiếu minh chứng thì khóa ở 0 điểm, bổ sung ở màn Kê khai. */
function LockedNote({ condition }: { condition: Condition }) {
  return (
    <p className="mt-2 flex flex-wrap items-center gap-x-2 text-warning">
      Chưa đủ minh chứng nên tính 0 điểm.
      <Link
        href={{ pathname: "/lcd/ke-khai", query: { "dieu-kien": condition.code } }}
        className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "text-primary")}
      >
        Kê khai<span className="sr-only"> điều kiện {condition.number}</span>
      </Link>
    </p>
  );
}

interface ScoreFieldProps extends Omit<ConditionScoreRowProps, "condition"> {
  number: string;
  maxPoints: number;
}

function ScoreField({ number, maxPoints, score, error, onScoreChange }: ScoreFieldProps) {
  const inputId = useId();
  const errorId = useId();
  return (
    <div className="w-40 shrink-0">
      <div className="flex items-center justify-end gap-2">
        <label htmlFor={inputId} className="sr-only">
          Điểm tự chấm điều kiện {number}, tối đa {maxPoints}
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
