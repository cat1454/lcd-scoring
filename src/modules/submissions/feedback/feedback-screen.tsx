import { requirePageUser } from "@/modules/auth";

import { DossierHistory } from "./dossier-history";
import { FeedbackCard } from "./feedback-card";
import { FeedbackHeader } from "./feedback-header";
import { formatDay } from "./format";
import { buildHistory } from "./history";
import { getFeedback, getSubmissionTimes } from "./queries";
import {
  type FeedbackItem,
  getSupplementState,
  hasOpenSupplement,
  summarizeSupplements,
  type SupplementState,
} from "./supplement";

type ReviewedItem = FeedbackItem & { state: SupplementState };

/** Màn Phản hồi từ Đoàn trường (wireframe 12). Đặt trong Suspense vì phải chờ phiên đăng nhập. */
export async function FeedbackScreen() {
  await requirePageUser("lcd");
  const [feedback, submittedAt] = await Promise.all([getFeedback(), getSubmissionTimes()]);
  const now = new Date();
  const items = feedback.map((item) => ({ ...item, state: getSupplementState(item, now) }));
  const returned = items.filter(({ status, state }) => status === "needs_supplement" && state !== "note");
  const others = items.filter((item) => !returned.includes(item));
  const history = buildHistory(submittedAt, items);

  return (
    <>
      <FeedbackHeader summary={summarizeSupplements(items.map(({ state }) => state))} />
      {returned.length > 0 && <ReturnNotice items={returned} />}
      {items.length === 0 && (
        <p className="rounded-xl border border-dashed px-6 py-12 text-center text-sm text-muted-foreground">
          Đoàn trường chưa có phản hồi nào cho hồ sơ của bạn.
        </p>
      )}
      <FeedbackSection title="Điều kiện bị trả lại" items={returned} />
      <FeedbackSection title="Phản hồi khác" items={others} />
      {history.length > 0 && <DossierHistory steps={history} />}
      {returned.length > 0 && (
        <p className="mt-4 text-sm text-muted-foreground">
          Điểm tự chấm và minh chứng của các điều kiện khác không bị mở lại.
        </p>
      )}
    </>
  );
}

function ReturnNotice({ items }: { items: ReviewedItem[] }) {
  const summary = summarizeSupplements(items.map(({ state }) => state));
  const { returned, pending, supplemented } = summary;
  const overdue = returned - pending - supplemented;
  const lastReturn = new Date(Math.max(...items.map(({ createdAt }) => createdAt.getTime())));
  return (
    <div className="mb-6 rounded-xl bg-danger-soft px-6 py-4 text-sm">
      <p className="font-semibold text-danger">Đoàn trường trả lại hồ sơ ngày {formatDay(lastReturn)}</p>
      <p className="mt-1">
        {hasOpenSupplement(summary)
          ? "Bổ sung các điều kiện bên dưới rồi bấm Gửi lại hồ sơ. Các điều kiện khác giữ nguyên."
          : "Các điều kiện bên dưới đã hết hạn bổ sung nên không gửi lại được."}
      </p>
      {supplemented > 0 && pending > 0 && (
        <p className="mt-1">
          Đã bổ sung {supplemented} / {returned} điều kiện{overdue > 0 && `, ${overdue} điều kiện đã quá hạn`}. Nếu gửi
          lại bây giờ, còn {pending} điều kiện chưa bổ sung; bạn gửi tiếp được tới hạn bổ sung.
        </p>
      )}
    </div>
  );
}

function FeedbackSection({ title, items }: { title: string; items: ReviewedItem[] }) {
  if (items.length === 0) return null;
  return (
    <section className="mb-6">
      <h2 className="mb-3 font-bold">{title}</h2>
      <ul className="space-y-4">
        {items.map((item) => (
          <li key={item.condition.code}>
            <FeedbackCard item={item} state={item.state} />
          </li>
        ))}
      </ul>
    </section>
  );
}
