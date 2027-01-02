import { ChevronRight } from "lucide-react";

import { StatusBadge } from "@/components/ui/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

import { formatSchoolYear, getAwardTitleTone } from "../format";
import { describeAwardTitleRule, formatDay, formatScore } from "../unit-result/format";
import type { HistoryCriteriaGroup, HistoryCriteriaSetView } from "./criteria-set-view";

interface CriteriaSetPanelProps {
  schoolYear: string;
  criteriaSet: HistoryCriteriaSetView | null;
}

export function CriteriaSetPanel({ schoolYear, criteriaSet }: CriteriaSetPanelProps) {
  if (!criteriaSet) {
    return (
      <section className="surface px-6 py-12 text-center text-sm text-muted-foreground">
        Năm học {formatSchoolYear(schoolYear)} chưa chốt bộ tiêu chí.
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <CriteriaSummaryCard criteriaSet={criteriaSet} />

      <section aria-labelledby="lich-su-bo-tieu-chi">
        <h2 id="lich-su-bo-tieu-chi" className="mb-3 text-lg font-bold">
          Các tiêu chí và điều kiện
        </h2>
        <div className="surface divide-y divide-border overflow-hidden">
          {criteriaSet.criteria.map((criterion) => (
            <CriterionDetails key={criterion.code} criterion={criterion} />
          ))}
        </div>
      </section>

      {criteriaSet.bonusItems.length > 0 && (
        <section aria-labelledby="lich-su-muc-thuong">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="lich-su-muc-thuong" className="text-lg font-bold">
              Điểm thưởng
            </h2>
            <p className="text-sm text-muted-foreground tabular-nums">
              Trần điểm thưởng chung: {formatScore(criteriaSet.bonusCap)} điểm
            </p>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-full">Mục thưởng</TableHead>
                <TableHead className="text-right">Điểm tối đa</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {criteriaSet.bonusItems.map((item) => (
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
                  <TableCell className="text-right font-semibold whitespace-nowrap tabular-nums">
                    {formatScore(item.maxPoints)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      )}

      {criteriaSet.deductionItems.length > 0 && (
        <section aria-labelledby="lich-su-muc-tru" className="surface px-5 py-4">
          <h2 id="lich-su-muc-tru" className="font-bold">
            Điểm trừ
          </h2>
          <ul className="mt-3 divide-y divide-border text-sm">
            {criteriaSet.deductionItems.map((item) => (
              <li key={item.code} className="py-2 text-muted-foreground first:pt-0 last:pb-0">
                {item.title}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function CriteriaSummaryCard({ criteriaSet }: { criteriaSet: HistoryCriteriaSetView }) {
  return (
    <section className="surface space-y-5 p-5" aria-label="Thông tin phiên bản bộ tiêu chí">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold">Phiên bản {criteriaSet.version}</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {criteriaSet.finalizedAt ? `Chốt ngày ${formatDay(criteriaSet.finalizedAt)}` : "Chưa chốt"}
            {criteriaSet.sourceFileName ? ` · Tệp nguồn: ${criteriaSet.sourceFileName}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-3 tabular-nums">
          <SummaryMetric label="Số điều kiện" value={String(criteriaSet.conditionCount)} />
          <SummaryMetric label="Tổng điểm tiêu chí" value={formatScore(criteriaSet.totalConditionPoints)} />
          <SummaryMetric label="Trần điểm thưởng" value={formatScore(criteriaSet.bonusCap)} />
        </div>
      </div>
      {criteriaSet.awardTitles.length > 0 && (
        <div className="border-t pt-4">
          <h3 className="text-sm font-semibold">Mốc xếp loại</h3>
          <ul className="mt-2.5 space-y-2 text-sm">
            {criteriaSet.awardTitles.map((title) => (
              <li key={title.code} className="flex flex-wrap items-center gap-2.5">
                <StatusBadge tone={getAwardTitleTone(title)}>{title.name}</StatusBadge>
                <span className="text-muted-foreground">
                  {describeAwardTitleRule(title, criteriaSet.awardTitles)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function SummaryMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-muted px-3.5 py-2">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-lg font-bold">{value}</p>
    </div>
  );
}

function CriterionDetails({ criterion }: { criterion: HistoryCriteriaGroup }) {
  return (
    <details open className="group">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset [&::-webkit-details-marker]:hidden">
        <div className="flex min-w-0 items-start gap-2">
          <ChevronRight
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90"
          />
          <div className="min-w-0">
            <p className="font-semibold">Tiêu chí {criterion.number}</p>
            <p className="text-sm text-muted-foreground">{criterion.title}</p>
          </div>
        </div>
        <span className="shrink-0 text-sm font-bold whitespace-nowrap tabular-nums">
          {formatScore(criterion.maxPoints)} điểm
        </span>
      </summary>
      <div className="space-y-4 border-t bg-muted/30 px-5 py-4">
        {criterion.sections.map((section) => (
          <div key={section.code} className="space-y-2">
            <h3 className="text-sm font-semibold">
              Nội dung {section.number}: {section.title}
            </h3>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-full">Điều kiện</TableHead>
                  <TableHead className="text-right">Điểm tối đa</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {section.conditions.map((condition) => (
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
                    <TableCell className="text-right font-semibold whitespace-nowrap tabular-nums">
                      {formatScore(condition.maxPoints)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ))}
      </div>
    </details>
  );
}
