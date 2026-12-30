import { Fragment } from "react";

import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

import { listConditions, sumMaxPoints } from "../completeness";
import { type ScoreDraft, type ScoreErrors, sumScores } from "../self-scoring";
import type { Criterion } from "../types";
import { ConditionScoreRow } from "./condition-score-row";

interface CriterionScoreTableProps {
  criteria: Criterion[];
  scores: ScoreDraft;
  /** Mọi lỗi đang có, kể cả ô chưa nhập. */
  errors: ScoreErrors;
  /** Đã bấm gửi nên báo cả ô chưa nhập. */
  showsErrors: boolean;
  openCodes: string[];
  onToggle: (criterionCode: string) => void;
  onScoreChange: (conditionCode: string, score: string) => void;
}

/** Dòng tiêu chí chỉ hiện tổng; mở "Chi tiết" để nhập điểm từng điều kiện. */
export function CriterionScoreTable({ criteria, openCodes, onToggle, ...props }: CriterionScoreTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-full">Tiêu chí</TableHead>
          <TableHead className="text-right">Tự chấm</TableHead>
          <TableHead>
            <span className="sr-only">Mở chi tiết</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {criteria.map((criterion) => {
          const isOpen = openCodes.includes(criterion.code);
          const detailId = `chi-tiet-${criterion.code}`;
          return (
            <Fragment key={criterion.code}>
              <CriterionRow
                {...props}
                criterion={criterion}
                isOpen={isOpen}
                detailId={detailId}
                onToggle={() => onToggle(criterion.code)}
              />
              <TableRow id={detailId} hidden={!isOpen}>
                <TableCell colSpan={3} className="bg-muted p-4">
                  <CriterionDetail {...props} criterion={criterion} />
                </TableCell>
              </TableRow>
            </Fragment>
          );
        })}
      </TableBody>
    </Table>
  );
}

interface CriterionRowProps extends Pick<CriterionScoreTableProps, "scores" | "errors" | "showsErrors"> {
  criterion: Criterion;
  isOpen: boolean;
  detailId: string;
  onToggle: () => void;
}

function CriterionRow({ criterion, scores, errors, showsErrors, isOpen, detailId, onToggle }: CriterionRowProps) {
  const conditions = listConditions(criterion);
  const selfScored = conditions.filter((condition) => condition.requiresDeclaration);
  const invalidCount = conditions.filter(({ code }) => code in errors).length;

  return (
    <TableRow>
      <TableCell className="py-3">
        <p className="font-semibold">Tiêu chí {criterion.number}</p>
        <p className="text-muted-foreground">{criterion.title}</p>
        {invalidCount > 0 && (
          <p className={cn("mt-1", showsErrors ? "text-danger" : "text-muted-foreground")}>
            Còn {invalidCount} điều kiện cần nhập điểm
          </p>
        )}
      </TableCell>
      <TableCell className="text-right whitespace-nowrap">
        {selfScored.length > 0 ? (
          <>
            <span className="text-base font-bold">{sumScores(conditions, scores)}</span>
            <span className="text-muted-foreground"> / {sumMaxPoints(selfScored)}</span>
          </>
        ) : (
          <StatusBadge tone="neutral">Đoàn trường tự chấm</StatusBadge>
        )}
      </TableCell>
      <TableCell className="text-right">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-primary"
          aria-expanded={isOpen}
          aria-controls={detailId}
          onClick={onToggle}
        >
          {isOpen ? "Thu gọn" : "Chi tiết"}
          <span className="sr-only"> tiêu chí {criterion.number}</span>
        </Button>
      </TableCell>
    </TableRow>
  );
}

type CriterionDetailProps = Pick<CriterionScoreTableProps, "scores" | "errors" | "showsErrors" | "onScoreChange"> & {
  criterion: Criterion;
};

function CriterionDetail({ criterion, scores, errors, showsErrors, onScoreChange }: CriterionDetailProps) {
  const conditions = listConditions(criterion);
  if (conditions.length === 0) return <p className="text-muted-foreground">Tiêu chí này chưa có điều kiện.</p>;

  return (
    <ul className="space-y-3">
      {conditions.map((condition) => {
        const score = scores[condition.code] ?? "";
        // Điểm sai báo ngay khi gõ; ô chưa nhập chỉ báo sau khi bấm gửi.
        const error = showsErrors || score.trim() ? errors[condition.code] : undefined;
        return (
          <ConditionScoreRow
            key={condition.code}
            condition={condition}
            score={score}
            error={error}
            onScoreChange={(value) => onScoreChange(condition.code, value)}
          />
        );
      })}
    </ul>
  );
}
