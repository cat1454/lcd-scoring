import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";

import { formatDay, formatDeadline } from "./format";
import { SentEvidence } from "./sent-evidence";
import type { FeedbackItem, SupplementState } from "./supplement";

export function FeedbackCard({ item, state }: { item: FeedbackItem; state: SupplementState }) {
  const { criterion, section, condition, supplementDeadline } = item;
  return (
    <article className="rounded-xl border px-6 py-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">
            Tiêu chí {criterion.number} · Nội dung {section.number} · Điều kiện {condition.number}
          </p>
          <h3 className="mt-1 font-semibold">{condition.title}</h3>
        </div>
        <SupplementBadge state={state} />
      </div>
      <div className="mt-4 rounded-r-lg border-l-4 border-info bg-muted px-5 py-3 text-sm">
        <p className="font-semibold text-info">Đoàn trường · {formatDay(item.createdAt)}</p>
        <p className="mt-1 whitespace-pre-line wrap-anywhere">{item.content}</p>
      </div>
      {supplementDeadline && state !== "resent" && (
        <p className="mt-3 text-sm">
          Hạn bổ sung: <span className="font-semibold">{formatDeadline(supplementDeadline)}</span>
          {state === "overdue" && ". Đã hết hạn nên Đoàn trường chấm theo minh chứng đã gửi."}
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <SentEvidence condition={condition} entry={item.submittedEntry} />
        {(state === "pending" || state === "supplemented") && (
          <Link
            href={`/lcd/ke-khai?${new URLSearchParams({ "dieu-kien": condition.code })}`}
            className={buttonVariants({ variant: state === "pending" ? "default" : "outline" })}
          >
            {state === "pending" ? "Bổ sung" : "Sửa lại"}
            <span className="sr-only"> điều kiện {condition.number}</span>
          </Link>
        )}
      </div>
    </article>
  );
}

function SupplementBadge({ state }: { state: SupplementState }) {
  switch (state) {
    case "pending":
      return <StatusBadge tone="warning">Chưa bổ sung</StatusBadge>;
    case "supplemented":
      return <StatusBadge tone="success">Đã bổ sung</StatusBadge>;
    case "overdue":
      return <StatusBadge tone="danger">Quá hạn bổ sung</StatusBadge>;
    case "resent":
      return <StatusBadge tone="info">Đã gửi lại</StatusBadge>;
    case "note":
      return <StatusBadge tone="neutral">Không cần bổ sung</StatusBadge>;
  }
}
