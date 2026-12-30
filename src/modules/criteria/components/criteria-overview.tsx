import type { ReactNode } from "react";

import { StatusBadge } from "@/components/ui/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

import { describeAwardTitle, formatDate, formatNumber } from "../format";
import type { CriteriaSummary } from "../summary";

interface CriteriaOverviewProps {
  title: string;
  summary: CriteriaSummary;
  /** Ghi chú cuối cột phải. */
  note: string;
}

const TITLE_TONES = ["info", "success", "neutral"] as const;

/** Con số tổng, bảng tiêu chí, kỳ đánh giá và mốc xếp loại; dùng cho cả bản xem trước và bản đã chốt. */
export function CriteriaOverview({ title, summary, note }: CriteriaOverviewProps) {
  return (
    <>
      <Totals summary={summary} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section>
          <h2 className="mb-3 text-lg font-semibold">{title}</h2>
          <CriteriaTable criteria={summary.criteria} />
        </section>
        <div className="flex flex-col gap-4 lg:mt-10">
          <PeriodCard period={summary.period} />
          <AwardCard awardTitles={summary.awardTitles} />
          <p className="rounded-xl border bg-muted px-5 py-4 text-sm text-muted-foreground">{note}</p>
        </div>
      </div>
    </>
  );
}

function Totals({ summary }: { summary: CriteriaSummary }) {
  const figures = [
    { value: summary.criteria.length, label: "tiêu chí" },
    { value: summary.sectionCount, label: "nội dung đánh giá" },
    { value: summary.conditionCount, label: "điều kiện" },
    { value: summary.conditionPoints, label: "điểm tiêu chí" },
    { value: summary.bonusCap, label: "điểm thưởng tối đa" },
  ];
  return (
    <dl className="mb-6 grid grid-cols-5 divide-x rounded-xl border py-4">
      {figures.map(({ value, label }) => (
        <div key={label} className="flex flex-col-reverse px-5">
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="text-2xl font-bold text-primary">{formatNumber(value)}</dd>
        </div>
      ))}
    </dl>
  );
}

function CriteriaTable({ criteria }: Pick<CriteriaSummary, "criteria">) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Tiêu chí</TableHead>
          <TableHead>Tên</TableHead>
          <TableHead className="text-right">Điều kiện</TableHead>
          <TableHead className="text-right">Điểm</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {criteria.map(({ code, title, conditionCount, points }) => (
          <TableRow key={code}>
            <TableCell className="font-semibold whitespace-nowrap">{code.replace("TC", "Tiêu chí ")}</TableCell>
            <TableCell>{title}</TableCell>
            <TableCell className="text-right tabular-nums">{conditionCount}</TableCell>
            <TableCell className="text-right tabular-nums">{formatNumber(points)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function PeriodCard({ period }: Pick<CriteriaSummary, "period">) {
  const rows = [
    ["Năm học", period.schoolYear.replace("-", "–")],
    ["Tính hoạt động", `${formatDate(period.activityStartsOn)} đến hết ${formatDate(period.activityEndsOn)}`],
    ["Hạn nộp hồ sơ", `Hết ngày ${formatDate(period.submissionDeadline)}`],
  ];
  return (
    <Card title="Kỳ đánh giá">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="font-medium">{value}</dd>
        </div>
      ))}
    </Card>
  );
}

function AwardCard({ awardTitles }: Pick<CriteriaSummary, "awardTitles">) {
  return (
    <Card title="Mốc xếp loại">
      {awardTitles.map((title, index) => (
        <div key={title.code} className="flex flex-col gap-1">
          <dt>
            <StatusBadge tone={TITLE_TONES[index] ?? "neutral"}>{title.name}</StatusBadge>
          </dt>
          <dd>{describeAwardTitle(title, awardTitles)}</dd>
        </div>
      ))}
    </Card>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border px-5 py-4">
      <h2 className="mb-3 font-semibold">{title}</h2>
      <dl className="flex flex-col gap-3 text-sm">{children}</dl>
    </section>
  );
}
