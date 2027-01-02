import { BigNumber } from "@prisma/orm-postgres/runtime";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";

import type { RankingUnit } from "../board-state";
import { formatSchoolYear } from "../format";
import { formatScore, toPercentWidth } from "../unit-result/format";
import { buildHistoryHref, HISTORY_BASE_PATH, type HistoryTab } from "./query-params";
import type { HistoryUnitTimelineRow } from "./read-history";

interface UnitTimelineCardProps {
  selectedSchoolYear: string;
  tab: HistoryTab;
  detailUnitId: string | null;
  units: readonly RankingUnit[];
  selectedUnitId: string | null;
  timeline: readonly HistoryUnitTimelineRow[];
}

const ZERO = new BigNumber(0);

export function UnitTimelineCard({
  selectedSchoolYear,
  tab,
  detailUnitId,
  units,
  selectedUnitId,
  timeline,
}: UnitTimelineCardProps) {
  const maxScore = timeline.reduce(
    (max, row) => (row.published && row.hasResult && row.totalScore.isGreaterThan(max) ? row.totalScore : max),
    ZERO,
  );

  return (
    <aside className="surface p-5" aria-labelledby="mot-lcd-qua-cac-nam">
      <h2 id="mot-lcd-qua-cac-nam" className="text-base font-bold">
        Một Liên chi đoàn qua các năm
      </h2>
      <form method="get" action={HISTORY_BASE_PATH} className="mt-3 flex items-center gap-2">
        <input type="hidden" name="nam" value={selectedSchoolYear} />
        <input type="hidden" name="xem" value={tab} />
        {tab === "diem" && detailUnitId && (
          <input type="hidden" name="chi-tiet" value={detailUnitId} />
        )}
        <div className="min-w-0 flex-1">
          <NativeSelect
            key={selectedUnitId ?? "none"}
            name="don-vi"
            aria-label="Chọn Liên chi đoàn"
            defaultValue={selectedUnitId ?? ""}
            className="h-9 bg-background text-sm"
          >
            {units.map((unit) => (
              <NativeSelectOption key={unit.id} value={unit.id}>
                {unit.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        <Button type="submit" variant="outline" size="sm" className="h-9 shrink-0">
          Xem
        </Button>
      </form>

      <ul className="mt-5 space-y-4">
        {timeline.map((row) => {
          const isCurrent = row.schoolYear === selectedSchoolYear;
          const barWidth = row.published && row.hasResult ? toPercentWidth(row.totalScore, maxScore) : 0;
          return (
            <li key={row.schoolYear}>
              <Link
                href={buildHistoryHref({ schoolYear: row.schoolYear, tab, unitId: selectedUnitId })}
                className={cn(
                  "block rounded-lg p-2 -mx-2 outline-none transition-colors hover:bg-muted/70 focus-visible:ring-2 focus-visible:ring-ring",
                  isCurrent && "bg-primary-soft/50",
                )}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                  <span className="font-semibold tabular-nums">{formatSchoolYear(row.schoolYear)}</span>
                  {row.published ? (
                    row.hasResult ? (
                      <span className="text-xs font-medium text-muted-foreground tabular-nums">
                        {formatScore(row.totalScore)} điểm · {row.awardTitleName}
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">Chưa có dữ liệu</span>
                    )
                  ) : (
                    <span className="text-xs text-muted-foreground">Chưa công bố</span>
                  )}
                </div>
                <div aria-hidden="true" className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${barWidth}%` }} />
                </div>
              </Link>
            </li>
          );
        })}
      </ul>

      <p className="mt-5 text-xs text-muted-foreground">
        Tổng điểm gồm điểm tiêu chí, điểm thưởng trừ điểm trừ.
      </p>
    </aside>
  );
}
