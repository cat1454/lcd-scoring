import { Clock } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { requirePageUser } from "@/modules/auth";
import { db } from "@/prisma/db";

import { formatSchoolYear, getAwardTitleTone } from "../format";
import { getLcdUnits } from "../lcd-units";
import { CriteriaBreakdown } from "./criteria-breakdown";
import { describeAwardTitleRule, formatDay, formatScore } from "./format";
import { RankingTable } from "./ranking-table";
import { type PublishedUnitResult, readUnitResult } from "./read-unit-result";

const HERO_STYLES = {
  info: { card: "bg-info-soft", heading: "text-info" },
  success: { card: "bg-success-soft", heading: "text-success" },
  neutral: { card: "bg-muted", heading: "text-foreground" },
} as const;

/** Màn Kết quả của Liên chi đoàn (wireframe 13). Đặt trong Suspense vì phải chờ phiên đăng nhập. */
export async function UnitResultScreen() {
  const user = await requirePageUser("lcd");
  const result = await readUnitResult(db, user.unitId, getLcdUnits());

  if (!result.published) {
    return (
      <>
        <PageHeader
          title={result.schoolYear ? `Kết quả năm học ${formatSchoolYear(result.schoolYear)}` : "Kết quả"}
        />
        <section className="surface flex flex-col items-center px-6 py-14 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
            <Clock className="size-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-bold">Đoàn trường chưa công bố kết quả</h2>
          <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
            Khi Đoàn trường chốt và công bố xếp loại, danh hiệu, điểm chính thức và bảng xếp hạng sẽ hiển thị tại đây.
          </p>
        </section>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title={`Kết quả năm học ${formatSchoolYear(result.schoolYear)}`}
        description={`Đoàn trường đã công bố xếp loại ngày ${formatDay(result.publishedAt)}`}
      />
      <div className="space-y-8">
        <ResultHero result={result} />
        <CriteriaBreakdown
          criteria={result.criteria}
          criteriaScore={result.unit.criteriaScore}
          selfCriteriaMaxPoints={result.unit.selfCriteriaMaxPoints}
          schoolCriteriaMaxPoints={result.unit.schoolCriteriaMaxPoints}
          bonus={result.bonus}
          deduction={result.deduction}
        />
        <RankingTable standings={result.standings} awardTitles={result.awardTitles} />
      </div>
    </>
  );
}

function ResultHero({ result }: { result: PublishedUnitResult }) {
  const { unit, awardTitles, standings } = result;
  const tone = getAwardTitleTone(unit.awardTitle);
  const style = HERO_STYLES[tone];
  const hasThreshold = unit.awardTitle.minTotalScore !== null || unit.awardTitle.quotaPercent !== null;
  const hasDeduction = unit.deductionScore.isGreaterThan(0);

  return (
    <section
      aria-labelledby="ket-qua-xep-loai"
      className={`flex flex-wrap items-center justify-between gap-6 rounded-xl px-6 py-6 ${style.card}`}
    >
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-foreground">
          {hasThreshold ? `${unit.name} đạt` : `Xếp loại của ${unit.name}`}
        </p>
        <h2 id="ket-qua-xep-loai" className={`mt-1 text-3xl font-bold tracking-tight ${style.heading}`}>
          {unit.awardTitle.name}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {describeAwardTitleRule(unit.awardTitle, awardTitles)}
        </p>
        {unit.councilDecision && (
          <p className="mt-2 text-sm text-foreground">
            Quyết định của Hội đồng thi đua: {unit.councilDecision}
          </p>
        )}
      </div>
      <div className="grid shrink-0 grid-cols-3 gap-3">
        <MetricCard
          label="Hạng"
          value={String(unit.rank)}
          note={`/ ${standings.length} đơn vị`}
          valueClassName="text-foreground"
        />
        <MetricCard
          label="Điểm chính thức"
          value={formatScore(unit.totalScore)}
          note={`Tiêu chí ${formatScore(unit.criteriaScore)} · Thưởng ${formatScore(unit.bonusScore)}${hasDeduction ? ` · Trừ ${formatScore(unit.deductionScore)}` : ""}`}
          valueClassName="text-foreground"
        />
        <MetricCard
          label="Tự chấm"
          value={formatScore(unit.selfTotalScore)}
          note="Chỉ gồm phần Liên chi đoàn tự chấm"
          valueClassName="text-muted-foreground"
        />
      </div>
    </section>
  );
}

interface MetricCardProps {
  label: string;
  value: string;
  note: string;
  valueClassName: string;
}

function MetricCard({ label, value, note, valueClassName }: MetricCardProps) {
  return (
    <div className="flex min-w-36 flex-col justify-between rounded-xl bg-background px-4 py-3 shadow-xs">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className={`mt-1 text-3xl font-bold tabular-nums ${valueClassName}`}>{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{note}</p>
    </div>
  );
}
