import { Clock } from "lucide-react";
import Link from "next/link";

import { UnitLogo } from "@/components/layout/unit-logo";
import { buttonVariants } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

import { CouncilDecisionNotice } from "../components/council-decision-notice";
import { formatSchoolYear } from "../format";
import { formatScore } from "../unit-result/format";
import { buildCouncilDecisions } from "../view-model";
import { buildHistoryHref } from "./query-params";
import type { HistoryYearScores } from "./read-history";

interface StandingsPanelProps {
  schoolYear: string;
  unitId: string | null;
  yearScores: HistoryYearScores;
}

export function StandingsPanel({ schoolYear, unitId, yearScores }: StandingsPanelProps) {
  if (!yearScores.published) {
    return <UnpublishedNotice schoolYear={schoolYear} unitId={unitId} />;
  }

  return (
    <>
      <CouncilDecisionNotice decisions={buildCouncilDecisions(yearScores.standings)} />
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-20 text-center">Hạng</TableHead>
            <TableHead>Liên chi đoàn</TableHead>
            <TableHead className="text-right">Tổng điểm</TableHead>
            <TableHead>Xếp loại</TableHead>
            <TableHead className="w-32 text-right">
              <span className="sr-only">Chi tiết</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {yearScores.standings.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                Chưa có kết quả xếp loại đã lưu cho năm học này.
              </TableCell>
            </TableRow>
          )}
          {yearScores.standings.map((row) => (
            <TableRow key={row.unitId}>
              <TableCell className="text-center font-bold tabular-nums">{row.rank}</TableCell>
              <TableCell className="font-semibold">
                <div className="flex items-center gap-3">
                  <UnitLogo unitId={row.unitId} className="size-7" />
                  <span>{row.unitName}</span>
                </div>
              </TableCell>
              <TableCell className="text-right font-bold whitespace-nowrap tabular-nums">
                {formatScore(row.totalScore)}
              </TableCell>
              <TableCell>
                <StatusBadge tone={row.awardTitleTone}>{row.awardTitleName}</StatusBadge>
              </TableCell>
              <TableCell className="text-right whitespace-nowrap">
                <Link
                  href={buildHistoryHref({
                    schoolYear,
                    tab: "diem",
                    unitId,
                    detailUnitId: row.unitId,
                    hash: "chi-tiet-don-vi",
                  })}
                  className="text-sm font-semibold text-primary hover:underline"
                >
                  Xem chi tiết
                </Link>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </>
  );
}

export function UnpublishedNotice({ schoolYear, unitId }: { schoolYear: string; unitId: string | null }) {
  return (
    <section className="surface flex flex-col items-center px-6 py-14 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
        <Clock className="size-6" aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-lg font-bold">Chưa công bố</h2>
      <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
        Năm học {formatSchoolYear(schoolYear)} chưa công bố xếp loại nên chưa hiển thị điểm và thứ hạng. Bạn vẫn có thể xem bộ tiêu chí của năm học này.
      </p>
      <Link
        href={buildHistoryHref({ schoolYear, tab: "bo-tieu-chi", unitId })}
        className={buttonVariants({ variant: "outline", className: "mt-5" })}
      >
        Xem bộ tiêu chí năm học {formatSchoolYear(schoolYear)}
      </Link>
    </section>
  );
}
