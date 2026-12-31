import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";

import { getItemLabel } from "../item-label";
import { FeedbackQuote } from "./feedback-quote";
import { formatDeadline } from "./format";
import { SentEvidence } from "./sent-evidence";
import { type FeedbackItem, getLastReturn, getMessages, type SupplementState } from "./supplement";

/** Câu đi sau hạn bổ sung. */
const DEADLINE_NOTES: Partial<Record<SupplementState, string>> = {
  supplemented: "Đã sửa nhưng chưa gửi lại.",
  overdue: "Đã hết hạn nên Đoàn trường chấm theo minh chứng đã gửi.",
  not_resent: "Liên chi đoàn không gửi lại trong hạn nên Đoàn trường chấm theo minh chứng đã gửi.",
};

export function FeedbackCard({ item, state }: { item: FeedbackItem; state: SupplementState }) {
  const { place, condition, feedbacks } = item;
  const messages = getMessages(feedbacks);
  const deadline = getLastReturn(feedbacks)?.supplementDeadline;
  return (
    <article className="rounded-xl border px-6 py-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{place}</p>
          <h3 className="mt-1 font-semibold">{condition.title}</h3>
        </div>
        <SupplementBadge state={state} />
      </div>
      <div className="mt-4 space-y-3">
        {messages.map((feedback) => (
          <FeedbackQuote key={feedback.createdAt.getTime()} feedback={feedback} />
        ))}
      </div>
      {deadline && state !== "resent" && (
        <p className="mt-3 text-sm">
          Hạn bổ sung: <span className="font-semibold">{formatDeadline(deadline)}</span>
          {DEADLINE_NOTES[state] && `. ${DEADLINE_NOTES[state]}`}
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <SentEvidence condition={condition} entry={messages[0].reviewedEntry} />
        {(state === "pending" || state === "supplemented") && (
          <Link
            href={`/lcd/ke-khai?${new URLSearchParams({ "dieu-kien": condition.code })}`}
            className={buttonVariants({ variant: state === "pending" ? "default" : "outline" })}
          >
            {state === "pending" ? "Bổ sung" : "Sửa lại"}
            <span className="sr-only"> {getItemLabel(condition)}</span>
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
    case "not_resent":
      return <StatusBadge tone="neutral">Không gửi lại</StatusBadge>;
    case "note":
      return <StatusBadge tone="neutral">Không cần bổ sung</StatusBadge>;
  }
}
