import type { Feedback } from "../types";
import { FeedbackQuote } from "./feedback-quote";
import { formatDeadline } from "./format";
import { getLastReturn, getMessages } from "./supplement";

interface ReturnNoteProps {
  feedbacks: Feedback[];
  /** Quá hạn bổ sung thì chỉ xem, không hướng dẫn gửi lại nữa. */
  isOverdue: boolean;
}

/** Lời trả lại và hạn bổ sung, hiện ở màn Kê khai của mục bị trả lại. */
export function ReturnNote({ feedbacks, isOverdue }: ReturnNoteProps) {
  const deadline = getLastReturn(feedbacks)?.supplementDeadline;
  return (
    <section className="space-y-3 rounded-xl border px-6 py-5 text-sm">
      <h2 className="font-bold">Đoàn trường yêu cầu bổ sung</h2>
      {getMessages(feedbacks).map((feedback) => (
        <FeedbackQuote key={feedback.createdAt.getTime()} feedback={feedback} />
      ))}
      {deadline && (
        <p>
          Hạn bổ sung: <span className="font-semibold">{formatDeadline(deadline)}</span>
        </p>
      )}
      {!isOverdue && (
        <p className="text-muted-foreground">
          Bổ sung xong thì bấm Lưu minh chứng, kể cả khi chỉ thêm tệp vào thư mục Drive cũ, rồi gửi lại ở màn Phản hồi.
        </p>
      )}
    </section>
  );
}
