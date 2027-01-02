import { BigNumber } from "@prisma/orm-postgres/runtime";
import { ChevronRight } from "lucide-react";

import { StatusBadge } from "@/components/ui/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

import { formatScore, toPercentWidth } from "./format";
import type {
  UnitBonusResult,
  UnitCriterionResult,
  UnitDeductionResult,
} from "./read-unit-result";

interface CriteriaBreakdownProps {
  criteria: UnitCriterionResult[];
  criteriaScore: BigNumber;
  selfCriteriaMaxPoints: BigNumber;
  schoolCriteriaMaxPoints: BigNumber;
  bonus: UnitBonusResult;
  deduction: UnitDeductionResult;
}

const ZERO = new BigNumber(0);

/** Chi tiết điểm theo từng tiêu chí (mở xem từng điều kiện), điểm thưởng và điểm trừ. */
export function CriteriaBreakdown({
  criteria,
  criteriaScore,
  selfCriteriaMaxPoints,
  schoolCriteriaMaxPoints,
  bonus,
  deduction,
}: CriteriaBreakdownProps) {
  const totalMaxPoints = criteria.reduce((sum, item) => sum.plus(item.maxPoints), ZERO);
  const hasSelfCriteria = criteria.some((item) => item.selfScore !== null);
  const criteriaSelfTotal = criteria.reduce((sum, item) => (item.selfScore ? sum.plus(item.selfScore) : sum), ZERO);

  return (
    <div className="space-y-6">
      <section aria-labelledby="ket-qua-tieu-chi">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="ket-qua-tieu-chi" className="text-lg font-bold">
              Theo từng tiêu chí
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Bấm vào từng tiêu chí để xem điểm từng điều kiện. Tổng tự chấm chỉ cộng phần Liên chi đoàn tự chấm
              {schoolCriteriaMaxPoints.isGreaterThan(0)
                ? ` (${formatScore(selfCriteriaMaxPoints)} / ${formatScore(totalMaxPoints)} điểm; phần Đoàn trường tự chấm là ${formatScore(schoolCriteriaMaxPoints)} điểm).`
                : "."}
            </p>
          </div>
          <ScoreLegend />
        </div>
        <div className="surface divide-y divide-border overflow-hidden">
          {criteria.map((criterion) => (
            <CriterionItem key={criterion.code} criterion={criterion} />
          ))}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-muted/60 px-5 py-3.5 text-sm">
            <span className="font-semibold">Tổng điểm bộ tiêu chí</span>
            <div className="flex items-center gap-4 tabular-nums">
              <span className="text-muted-foreground">
                tự chấm {hasSelfCriteria ? formatScore(criteriaSelfTotal) : "–"}
              </span>
              <span className="font-bold">
                {formatScore(criteriaScore)} / {formatScore(totalMaxPoints)}
              </span>
            </div>
          </div>
        </div>
      </section>

      <BonusCard bonus={bonus} />
      <DeductionCard deduction={deduction} />
    </div>
  );
}

function ScoreLegend() {
  return (
    <div className="flex items-center gap-4 text-xs font-medium text-muted-foreground">
      <span className="inline-flex items-center gap-1.5">
        <span aria-hidden="true" className="size-2.5 rounded-sm bg-primary" />
        Chính thức
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span aria-hidden="true" className="size-2.5 rounded-sm bg-primary/30" />
        Tự chấm
      </span>
    </div>
  );
}

function CriterionItem({ criterion }: { criterion: UnitCriterionResult }) {
  const selfWidth = criterion.selfScore === null ? 0 : toPercentWidth(criterion.selfScore, criterion.maxPoints);
  const officialWidth = toPercentWidth(criterion.officialScore, criterion.maxPoints);

  return (
    <details className="group">
      <summary className="grid cursor-pointer list-none items-center gap-4 px-5 py-4 outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset lg:grid-cols-[minmax(14rem,1.2fr)_minmax(10rem,1.4fr)_auto] [&::-webkit-details-marker]:hidden">
        <div className="flex min-w-0 items-start gap-2">
          <ChevronRight
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90"
          />
          <div className="min-w-0">
            <p className="font-semibold">Tiêu chí {criterion.number}</p>
            <p className="line-clamp-2 text-sm text-muted-foreground">{criterion.title}</p>
          </div>
        </div>
        <div aria-hidden="true" className="space-y-1.5">
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary/30" style={{ width: `${selfWidth}%` }} />
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary" style={{ width: `${officialWidth}%` }} />
          </div>
        </div>
        <div className="flex items-center justify-end gap-4 text-sm whitespace-nowrap tabular-nums">
          <span className="text-muted-foreground">
            tự chấm {criterion.selfScore === null ? "–" : formatScore(criterion.selfScore)}
          </span>
          <span className="min-w-16 text-right font-bold">
            {formatScore(criterion.officialScore)} / {formatScore(criterion.maxPoints)}
          </span>
        </div>
      </summary>
      <div className="border-t bg-muted/30 px-5 py-3">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-full">Điều kiện</TableHead>
              <TableHead className="text-right">Tự chấm</TableHead>
              <TableHead className="text-right">Chính thức</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {criterion.conditions.map((condition) => (
              <TableRow key={condition.code}>
                <TableCell className="py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[0.8125rem] font-semibold text-muted-foreground">
                      Điều kiện {condition.number}
                    </span>
                    {!condition.requiresDeclaration && (
                      <StatusBadge tone="neutral">Đoàn trường tự chấm</StatusBadge>
                    )}
                  </div>
                  <p className="mt-1">{condition.title}</p>
                </TableCell>
                <TableCell className="text-right whitespace-nowrap text-muted-foreground tabular-nums">
                  {condition.selfScore === null ? "–" : formatScore(condition.selfScore)}
                </TableCell>
                <TableCell className="text-right whitespace-nowrap tabular-nums">
                  <span className="font-semibold">{formatScore(condition.officialScore)}</span>
                  <span className="text-muted-foreground"> / {formatScore(condition.maxPoints)}</span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </details>
  );
}

function BonusCard({ bonus }: { bonus: UnitBonusResult }) {
  const isCapped = bonus.rawOfficialTotal.isGreaterThan(bonus.cap);

  return (
    <section aria-labelledby="ket-qua-diem-thuong" className="surface overflow-hidden">
      <details className="group">
        <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-4 px-5 py-4 outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset [&::-webkit-details-marker]:hidden">
          <div className="flex min-w-0 items-start gap-2">
            <ChevronRight
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90"
            />
            <div>
              <h2 id="ket-qua-diem-thuong" className="font-bold">
                Điểm thưởng
              </h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {isCapped
                  ? `Tổng các mục là ${formatScore(bonus.rawOfficialTotal)} điểm, tính sau trần chung ${formatScore(bonus.cap)} điểm.`
                  : `Trần điểm thưởng chung là ${formatScore(bonus.cap)} điểm.`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-sm whitespace-nowrap tabular-nums">
            <span className="text-muted-foreground">tự chấm {formatScore(bonus.selfTotal)}</span>
            <span className="font-bold">
              {formatScore(bonus.officialTotal)} / {formatScore(bonus.cap)}
            </span>
          </div>
        </summary>
        <div className="border-t bg-muted/30 px-5 py-3">
          {bonus.items.length === 0 ? (
            <p className="text-sm text-muted-foreground">Bộ tiêu chí không có mục điểm thưởng.</p>
          ) : (
            <div className="space-y-3">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-full">Mục thưởng</TableHead>
                    <TableHead className="text-right">Tự chấm</TableHead>
                    <TableHead className="text-right">Chính thức</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bonus.items.map((item) => (
                    <TableRow key={item.code}>
                      <TableCell className="py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[0.8125rem] font-semibold text-muted-foreground">
                            Mục thưởng {item.number}
                          </span>
                          {!item.requiresDeclaration && (
                            <StatusBadge tone="neutral">Đoàn trường tự chấm</StatusBadge>
                          )}
                        </div>
                        <p className="mt-1">{item.title}</p>
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap text-muted-foreground tabular-nums">
                        {item.selfScore === null ? "–" : formatScore(item.selfScore)}
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap tabular-nums">
                        <span className="font-semibold">{formatScore(item.officialScore)}</span>
                        <span className="text-muted-foreground"> / {formatScore(item.maxPoints)}</span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <dl className="flex flex-wrap justify-end gap-x-6 gap-y-1 text-sm tabular-nums">
                <div className="flex gap-2">
                  <dt className="text-muted-foreground">Tổng các mục:</dt>
                  <dd className="font-semibold">{formatScore(bonus.rawOfficialTotal)} điểm</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="text-muted-foreground">Tổng thưởng sau trần:</dt>
                  <dd className={cn("font-bold", isCapped && "text-warning")}>
                    {formatScore(bonus.officialTotal)} điểm
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </div>
      </details>
    </section>
  );
}

function DeductionCard({ deduction }: { deduction: UnitDeductionResult }) {
  const hasDeduction = deduction.officialTotal.isGreaterThan(0);

  return (
    <section aria-labelledby="ket-qua-diem-tru" className="surface px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="ket-qua-diem-tru" className="font-bold">
          Điểm trừ
        </h2>
        <span className={cn("text-sm font-bold tabular-nums", hasDeduction && "text-danger")}>
          {hasDeduction ? `−${formatScore(deduction.officialTotal)} điểm` : "0 điểm"}
        </span>
      </div>
      {deduction.items.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">Không có mục điểm trừ trong bộ tiêu chí.</p>
      ) : (
        <ul className="mt-3 divide-y divide-border text-sm">
          {deduction.items.map((item) => {
            const deducted = item.officialScore.isGreaterThan(0);
            return (
              <li key={item.code} className="flex items-start justify-between gap-4 py-2 first:pt-0 last:pb-0">
                <span className="text-muted-foreground">{item.title}</span>
                <span className={cn("font-semibold whitespace-nowrap tabular-nums", deducted && "text-danger")}>
                  {deducted ? `−${formatScore(item.officialScore)}` : "0"}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
