import { UnitLogo } from "@/components/layout/unit-logo";
import { StatusBadge } from "@/components/ui/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

import { formatScore } from "../format";
import type { RankingRowView } from "../view-types";

export function RankingTable({ rows }: { rows: readonly RankingRowView[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Hạng</TableHead>
          <TableHead>Liên chi đoàn</TableHead>
          <TableHead className="text-right">Điểm bộ tiêu chí</TableHead>
          <TableHead className="text-right">Điểm thưởng</TableHead>
          <TableHead className="text-right">Điểm trừ</TableHead>
          <TableHead className="text-right">Tổng</TableHead>
          <TableHead>Xếp loại</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.length === 0 && (
          <TableRow>
            <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
              Chưa có dữ liệu xếp loại của Liên chi đoàn nào.
            </TableCell>
          </TableRow>
        )}
        {rows.map((row) => (
          <TableRow key={row.unitId}>
            <TableCell className="tabular-nums">{row.rank ?? "–"}</TableCell>
            <TableCell className="font-semibold">
              <div className="flex items-center gap-3">
                <UnitLogo unitId={row.unitId} className="size-7" />
                <span>{row.unitName}</span>
              </div>
            </TableCell>
            <TableCell className="text-right tabular-nums">{formatScore(row.criteriaScore)}</TableCell>
            <TableCell className="text-right tabular-nums">{formatScore(row.bonusScore)}</TableCell>
            <TableCell className="text-right tabular-nums">{formatScore(row.deductionScore)}</TableCell>
            <TableCell className="text-right font-bold tabular-nums">{formatScore(row.totalScore)}</TableCell>
            <TableCell>
              <TitleCell row={row} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function TitleCell({ row }: { row: RankingRowView }) {
  if (row.titleName && row.titleTone) {
    return <StatusBadge tone={row.titleTone}>{row.titleName}</StatusBadge>;
  }
  if (row.isWaitingCouncil) {
    return <StatusBadge tone="warning">Chờ Hội đồng thi đua</StatusBadge>;
  }
  return <span className="text-muted-foreground">–</span>;
}
