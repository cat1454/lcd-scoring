import Link from "next/link";

import { UnitLogo } from "@/components/layout/unit-logo";
import { buttonVariants } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

import { getAwardTitleTone } from "../format";
import { CriteriaBreakdown } from "../unit-result/criteria-breakdown";
import { formatScore } from "../unit-result/format";
import type { PublishedUnitResult } from "../unit-result/read-unit-result";
import { buildHistoryHref } from "./query-params";
import type { HistoryYearScores } from "./read-history";
import { UnpublishedNotice } from "./standings-panel";

interface ScoresMatrixPanelProps {
  schoolYear: string;
  unitId: string | null;
  detailUnitId: string | null;
  yearScores: HistoryYearScores;
}

export function ScoresMatrixPanel({ schoolYear, unitId, detailUnitId, yearScores }: ScoresMatrixPanelProps) {
  if (!yearScores.published) {
    return <UnpublishedNotice schoolYear={schoolYear} unitId={unitId} />;
  }

  const matrix = yearScores.matrix;
  if (!matrix) return null;
  const closeHref = buildHistoryHref({ schoolYear, tab: "diem", unitId });

  return (
    <div className="space-y-6">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12 px-2 text-center">Hạng</TableHead>
            <TableHead className="min-w-52">Liên chi đoàn</TableHead>
            {matrix.columns.map((column) => (
              <TableHead key={column.code} className="px-2 text-right" title={column.title}>
                <div>Tiêu chí {column.number}</div>
                <div className="text-xs font-normal text-muted-foreground">/ {formatScore(column.maxPoints)}</div>
              </TableHead>
            ))}
            <TableHead className="px-2 text-right">Thưởng</TableHead>
            <TableHead className="px-2 text-right">Trừ</TableHead>
            <TableHead className="px-2 text-right">Tổng</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {matrix.rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={matrix.columns.length + 5} className="py-8 text-center text-muted-foreground">
                Chưa có kết quả điểm đã lưu cho năm học này.
              </TableCell>
            </TableRow>
          )}
          {matrix.rows.map((row) => {
            const isSelected = row.unitId === detailUnitId;
            return (
              <TableRow
                key={row.unitId}
                aria-current={isSelected ? "true" : undefined}
                className={cn(isSelected && "bg-primary-soft/60 hover:bg-primary-soft/80")}
              >
                <TableCell className="px-2 text-center font-bold tabular-nums">{row.rank}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <UnitLogo unitId={row.unitId} className="size-7" />
                    <div className="min-w-0">
                      <p className="font-semibold">{row.unitName}</p>
                      <Link
                        href={isSelected
                          ? closeHref
                          : buildHistoryHref({
                            schoolYear,
                            tab: "diem",
                            unitId,
                            detailUnitId: row.unitId,
                            hash: "chi-tiet-don-vi",
                          })}
                        className="text-xs font-semibold text-primary hover:underline"
                      >
                        {isSelected ? "Đóng chi tiết" : "Xem chi tiết"}
                      </Link>
                    </div>
                  </div>
                </TableCell>
                {matrix.columns.map((column) => (
                  <TableCell key={column.code} className="px-2 text-right whitespace-nowrap tabular-nums">
                    {formatScore(row.criterionScores[column.code])}
                  </TableCell>
                ))}
                <TableCell className="px-2 text-right whitespace-nowrap tabular-nums">
                  {formatScore(row.bonusScore)}
                </TableCell>
                <TableCell className="px-2 text-right whitespace-nowrap tabular-nums">
                  {formatScore(row.deductionScore)}
                </TableCell>
                <TableCell className="px-2 text-right font-bold whitespace-nowrap tabular-nums">
                  {formatScore(row.totalScore)}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      {yearScores.unitDetail && (
        <UnitDetailSection detail={yearScores.unitDetail} closeHref={closeHref} />
      )}
    </div>
  );
}

function UnitDetailSection({ detail, closeHref }: { detail: PublishedUnitResult; closeHref: string }) {
  const { unit } = detail;
  const tone = getAwardTitleTone(unit.awardTitle);

  return (
    <section id="chi-tiet-don-vi" className="scroll-mt-6 space-y-4">
      <div className="surface flex flex-wrap items-center justify-between gap-4 px-5 py-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-lg font-bold">Chi tiết điểm của {unit.name}</h2>
            <StatusBadge tone={tone}>{unit.awardTitle.name}</StatusBadge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground tabular-nums">
            Hạng {unit.rank} · Tổng điểm {formatScore(unit.totalScore)} (Tiêu chí {formatScore(unit.criteriaScore)} · Thưởng {formatScore(unit.bonusScore)} · Trừ {formatScore(unit.deductionScore)})
          </p>
          {unit.councilDecision && (
            <p className="mt-1 text-sm text-foreground">
              Quyết định của Hội đồng thi đua: {unit.councilDecision}
            </p>
          )}
        </div>
        <Link href={closeHref} className={buttonVariants({ variant: "outline", size: "sm" })}>
          Đóng chi tiết
        </Link>
      </div>
      <CriteriaBreakdown
        criteria={detail.criteria}
        criteriaScore={unit.criteriaScore}
        selfCriteriaMaxPoints={unit.selfCriteriaMaxPoints}
        schoolCriteriaMaxPoints={unit.schoolCriteriaMaxPoints}
        bonus={detail.bonus}
        deduction={detail.deduction}
      />
    </section>
  );
}
