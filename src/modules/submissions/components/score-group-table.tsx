import { Fragment } from "react";

import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

import { getDeclarationState } from "../completeness";
import { getGroupMaxPoints, type ScoreGroup, sumGroupScores } from "../score-groups";
import type { ScoreDraft, ScoreErrors } from "../self-scoring";
import { ConditionScoreRow } from "./condition-score-row";

interface ScoreGroupTableProps {
  groups: ScoreGroup[];
  scores: ScoreDraft;
  /** Mọi lỗi đang có, kể cả ô chưa nhập. */
  errors: ScoreErrors;
  /** Đã bấm gửi nên báo cả ô chưa nhập. */
  showsErrors: boolean;
  openCodes: string[];
  onToggle: (groupCode: string) => void;
  onScoreChange: (conditionCode: string, score: string) => void;
}

/** Dòng tiêu chí và điểm thưởng chỉ hiện tổng; mở "Chi tiết" để nhập điểm từng mục. */
export function ScoreGroupTable({ groups, openCodes, onToggle, ...props }: ScoreGroupTableProps) {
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
        {groups.map((group) => {
          const isOpen = openCodes.includes(group.code);
          const detailId = `chi-tiet-${group.code}`;
          return (
            <Fragment key={group.code}>
              <GroupRow
                {...props}
                group={group}
                isOpen={isOpen}
                detailId={detailId}
                onToggle={() => onToggle(group.code)}
              />
              <TableRow id={detailId} hidden={!isOpen}>
                <TableCell colSpan={3} className="bg-muted p-4">
                  <GroupDetail {...props} group={group} />
                </TableCell>
              </TableRow>
            </Fragment>
          );
        })}
      </TableBody>
    </Table>
  );
}

interface GroupRowProps extends Pick<ScoreGroupTableProps, "scores" | "errors" | "showsErrors"> {
  group: ScoreGroup;
  isOpen: boolean;
  detailId: string;
  onToggle: () => void;
}

function GroupRow({ group, scores, errors, showsErrors, isOpen, detailId, onToggle }: GroupRowProps) {
  const { heading, items } = group;
  const title = group.title ?? `${items.filter((item) => getDeclarationState(item).status === "complete").length} mục đã kê khai đủ`;
  const invalidCount = items.filter(({ code }) => code in errors).length;

  return (
    <TableRow>
      <TableCell className="py-3">
        <p className="font-semibold">{heading}</p>
        <p className="text-muted-foreground">{title}</p>
        {invalidCount > 0 && (
          <p className={cn("mt-1", showsErrors ? "text-danger" : "text-muted-foreground")}>
            Còn {invalidCount} mục cần nhập điểm
          </p>
        )}
      </TableCell>
      <TableCell className="text-right whitespace-nowrap">
        {items.some((item) => item.requiresDeclaration) ? (
          <>
            <span className="text-base font-bold">{sumGroupScores(group, scores)}</span>
            <span className="text-muted-foreground"> / {getGroupMaxPoints(group)}</span>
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
          <span className="sr-only"> {heading.toLocaleLowerCase("vi")}</span>
        </Button>
      </TableCell>
    </TableRow>
  );
}

type GroupDetailProps = Pick<ScoreGroupTableProps, "scores" | "errors" | "showsErrors" | "onScoreChange"> & {
  group: ScoreGroup;
};

function GroupDetail({ group, scores, errors, showsErrors, onScoreChange }: GroupDetailProps) {
  if (group.items.length === 0) return <p className="text-muted-foreground">Tiêu chí này chưa có điều kiện.</p>;

  return (
    <ul className="space-y-3">
      {group.items.map((condition) => {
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
