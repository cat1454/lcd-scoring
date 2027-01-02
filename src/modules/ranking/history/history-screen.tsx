import Link from "next/link";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";
import { requirePageUser } from "@/modules/auth";
import { db } from "@/prisma/db";

import { formatPublishedAt, formatSchoolYear } from "../format";
import { getLcdUnits } from "../lcd-units";
import { CriteriaSetPanel } from "./criteria-set-panel";
import { buildHistoryHref, HISTORY_BASE_PATH, type HistoryTab, type RawHistoryQuery } from "./query-params";
import { type HistoryPeriodSummary, readHistoryData } from "./read-history";
import { ScoresMatrixPanel } from "./scores-matrix-panel";
import { StandingsPanel } from "./standings-panel";
import { UnitTimelineCard } from "./unit-timeline-card";

interface HistoryScreenProps {
  searchParams: Promise<RawHistoryQuery>;
}

const HISTORY_TABS: { id: HistoryTab; label: string }[] = [
  { id: "xep-loai", label: "Xếp loại" },
  { id: "diem", label: "Điểm theo tiêu chí" },
  { id: "bo-tieu-chi", label: "Bộ tiêu chí" },
];

/** Màn Lịch sử theo năm của Đoàn trường (wireframe 08). Đặt trong Suspense vì chờ phiên đăng nhập và searchParams. */
export async function HistoryScreen({ searchParams }: HistoryScreenProps) {
  await requirePageUser("doan-truong");
  const rawQuery = await searchParams;
  const data = await readHistoryData(db, rawQuery, getLcdUnits());

  if (!data.selectedPeriod) {
    return (
      <>
        <PageHeader
          title="Lịch sử theo năm"
          description="Bộ tiêu chí, điểm và xếp loại của từng năm học"
        />
        <section className="surface px-6 py-12 text-center text-sm text-muted-foreground">
          Chưa có kỳ đánh giá nào trong hệ thống.
        </section>
      </>
    );
  }

  const { selectedPeriod } = data;
  const statusText = selectedPeriod.publishedAt !== null
    ? `Năm học ${formatSchoolYear(selectedPeriod.schoolYear)} · Đã công bố lúc ${formatPublishedAt(selectedPeriod.publishedAt)}`
    : `Năm học ${formatSchoolYear(selectedPeriod.schoolYear)} · Chưa công bố`;

  return (
    <>
      <PageHeader
        title="Lịch sử theo năm"
        description={`Bộ tiêu chí, điểm và xếp loại của từng năm học · ${statusText}`}
        actions={(
          <YearSelectorForm
            periods={data.periods}
            selectedSchoolYear={selectedPeriod.schoolYear}
            tab={data.tab}
            unitId={data.selectedUnitId}
            detailUnitId={data.detailUnitId}
          />
        )}
      />

      <nav
        aria-label="Nội dung lịch sử theo năm"
        className="mb-6 flex flex-wrap gap-1 border-b border-border"
      >
        {HISTORY_TABS.map((item) => {
          const isActive = item.id === data.tab;
          return (
            <Link
              key={item.id}
              href={buildHistoryHref({
                schoolYear: selectedPeriod.schoolYear,
                tab: item.id,
                unitId: data.selectedUnitId,
              })}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "-mb-px border-b-2 px-3.5 py-2.5 text-sm font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isActive
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className={cn("grid items-start gap-6", data.tab !== "diem" && "xl:grid-cols-[minmax(0,1fr)_20rem]")}>
        <div className="min-w-0">
          {data.tab === "xep-loai" && (
            <StandingsPanel
              schoolYear={selectedPeriod.schoolYear}
              unitId={data.selectedUnitId}
              yearScores={data.yearScores}
            />
          )}
          {data.tab === "diem" && (
            <ScoresMatrixPanel
              schoolYear={selectedPeriod.schoolYear}
              unitId={data.selectedUnitId}
              detailUnitId={data.detailUnitId}
              yearScores={data.yearScores}
            />
          )}
          {data.tab === "bo-tieu-chi" && (
            <CriteriaSetPanel
              schoolYear={selectedPeriod.schoolYear}
              criteriaSet={data.criteriaSet}
            />
          )}
        </div>
        <UnitTimelineCard
          selectedSchoolYear={selectedPeriod.schoolYear}
          tab={data.tab}
          detailUnitId={data.detailUnitId}
          units={data.units}
          selectedUnitId={data.selectedUnitId}
          timeline={data.timeline}
        />
      </div>
    </>
  );
}

interface YearSelectorFormProps {
  periods: readonly HistoryPeriodSummary[];
  selectedSchoolYear: string;
  tab: HistoryTab;
  unitId: string | null;
  detailUnitId: string | null;
}

function YearSelectorForm({
  periods,
  selectedSchoolYear,
  tab,
  unitId,
  detailUnitId,
}: YearSelectorFormProps) {
  return (
    <form method="get" action={HISTORY_BASE_PATH} className="flex items-center gap-2">
      <input type="hidden" name="xem" value={tab} />
      {unitId && <input type="hidden" name="don-vi" value={unitId} />}
      {tab === "diem" && detailUnitId && (
        <input type="hidden" name="chi-tiet" value={detailUnitId} />
      )}
      <NativeSelect
        key={selectedSchoolYear}
        name="nam"
        aria-label="Chọn năm học"
        defaultValue={selectedSchoolYear}
        className="h-9 bg-background text-sm"
      >
        {periods.map((period) => (
          <NativeSelectOption key={period.id} value={period.schoolYear}>
            Năm học {formatSchoolYear(period.schoolYear)}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <Button type="submit" variant="outline" size="sm" className="h-9 shrink-0">
        Xem
      </Button>
    </form>
  );
}
