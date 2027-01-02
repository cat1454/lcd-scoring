import { StatusBadge } from "@/components/ui/status-badge";

import { describeQuota } from "../format";
import type { AwardTitleSummaryView, CouncilCaseView, QuotaSummaryView } from "../view-types";

interface RankingSummaryProps {
  awardTitles: readonly AwardTitleSummaryView[];
  quota: QuotaSummaryView | null;
  councilCase: CouncilCaseView | null;
}

export function RankingSummary({ awardTitles, quota, councilCase }: RankingSummaryProps) {
  return (
    <div className="mb-6 flex flex-wrap gap-4">
      {awardTitles.map((title) => (
        <section key={title.code} className="surface min-w-44 flex-1 px-5 py-4">
          <StatusBadge tone={title.tone}>{title.name}</StatusBadge>
          {title.count === null ? (
            <p className="mt-3 text-sm text-muted-foreground">Chưa tính được</p>
          ) : (
            <p className="mt-2.5 flex items-baseline gap-1.5">
              <span className="text-2xl font-bold tabular-nums">{title.count}</span>
              <span className="text-sm text-muted-foreground">Liên chi đoàn</span>
            </p>
          )}
        </section>
      ))}
      {quota && (
        <section className="surface min-w-72 flex-[1.6] px-5 py-4 text-sm">
          <p>{describeQuota(quota)}</p>
          {councilCase && (
            <p className="mt-1.5 font-medium text-warning">
              Còn {councilCase.candidates.length} Liên chi đoàn đang chờ Hội đồng thi đua quyết định{" "}
              {councilCase.seats} suất cuối.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
