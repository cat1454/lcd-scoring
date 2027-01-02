import { StatusBadge } from "@/components/ui/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

import { getAwardTitleTone } from "../format";
import { formatScore } from "./format";
import type { StandingRow, UnitResultAwardTitle } from "./read-unit-result";

interface RankingTableProps {
  standings: StandingRow[];
  awardTitles: UnitResultAwardTitle[];
}

/** Bảng xếp hạng đầy đủ sau khi công bố: chỉ hiện hạng, tên đơn vị, tổng điểm và xếp loại. */
export function RankingTable({ standings, awardTitles }: RankingTableProps) {
  const titleByCode = new Map(awardTitles.map((title) => [title.code, title]));

  return (
    <section aria-labelledby="bang-xep-hang">
      <h2 id="bang-xep-hang" className="mb-3 text-lg font-bold">
        Bảng xếp hạng
      </h2>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-20 text-center">Hạng</TableHead>
            <TableHead>Liên chi đoàn</TableHead>
            <TableHead className="text-right">Tổng điểm</TableHead>
            <TableHead>Xếp loại</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {standings.map((row) => {
            const title = titleByCode.get(row.awardTitleCode);
            const tone = title ? getAwardTitleTone(title) : "neutral";
            return (
              <TableRow
                key={row.unitId}
                aria-current={row.isCurrentUnit ? "true" : undefined}
                className={cn(row.isCurrentUnit && "bg-primary-soft/60 font-semibold hover:bg-primary-soft/80")}
              >
                <TableCell className="text-center font-bold tabular-nums">{row.rank}</TableCell>
                <TableCell>
                  <div className="flex flex-wrap items-center gap-2">
                    <span>{row.unitName}</span>
                    {row.isCurrentUnit && <StatusBadge tone="info">Đơn vị của bạn</StatusBadge>}
                  </div>
                </TableCell>
                <TableCell className="text-right font-bold whitespace-nowrap tabular-nums">
                  {formatScore(row.totalScore)}
                </TableCell>
                <TableCell>
                  <StatusBadge tone={tone}>{row.awardTitleName}</StatusBadge>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </section>
  );
}
