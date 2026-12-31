import type { Feedback } from "../types";
import { formatDay } from "./format";

/** Lời phản hồi nguyên văn của Đoàn trường. */
export function FeedbackQuote({ feedback }: { feedback: Feedback }) {
  return (
    <div className="rounded-r-lg border-l-4 border-info bg-muted px-5 py-3 text-sm">
      <p className="font-semibold text-info">Đoàn trường · {formatDay(feedback.createdAt)}</p>
      <p className="mt-1 whitespace-pre-line wrap-anywhere">{feedback.content}</p>
    </div>
  );
}
