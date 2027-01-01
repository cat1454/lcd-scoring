import { PageHeader } from "@/components/layout/page-header";
import { requirePageUser } from "@/modules/auth";

import { DossierHistory } from "./dossier-history";
import { FeedbackCard } from "./feedback-card";
import { formatDay } from "./format";
import { buildHistory } from "./history";
import { getFeedback } from "./queries";
import { ResendPanel } from "./resend-panel";
import {
  countOpenSupplements,
  describeOpenSupplements,
  type FeedbackItem,
  getLastReturn,
  getSupplementState,
  isSupplemented,
  summarizeSupplements,
  type SupplementSummary,
} from "./supplement";

/** Màn Phản hồi từ Đoàn trường (wireframe 12). Đặt trong Suspense vì phải chờ phiên đăng nhập. */
export async function FeedbackScreen() {
  const user = await requirePageUser("lcd");
  const { items, sendings, schoolYear } = await getFeedback(user.unitId);
  const returned = items.filter(({ condition }) => condition.status === "needs_supplement");
  const others = items.filter((item) => !returned.includes(item));
  const summary = summarizeSupplements(returned.map(getSupplementState));
  const openSupplements = describeOpenSupplements(summary);
  const history = buildHistory(sendings, items);

  return (
    <>
      <PageHeader
        title="Phản hồi từ Đoàn trường"
        description={
          openSupplements ? `Hồ sơ được trả lại để bổ sung · ${openSupplements}` : "Không có mục nào cần bổ sung"
        }
      />
      {returned.length > 0 && <ReturnNotice items={returned} summary={summary} />}
      {items.length === 0 && (
        <p className="rounded-xl border border-dashed px-6 py-12 text-center text-sm text-muted-foreground">
          Đoàn trường chưa có phản hồi nào cho hồ sơ của bạn.
        </p>
      )}
      <FeedbackSection title="Mục bị trả lại" items={returned} />
      {schoolYear && (
        <ResendPanel
          // Sang năm học mới thì bỏ phần đang nhập của năm cũ.
          key={schoolYear}
          schoolYear={schoolYear}
          summary={summary}
          items={returned.map(({ condition }) => condition).filter(isSupplemented)}
        />
      )}
      <FeedbackSection title="Phản hồi khác" items={others} />
      {history.length > 0 && <DossierHistory steps={history} />}
      {returned.length > 0 && (
        <p className="mt-4 text-sm text-muted-foreground">
          Điểm tự chấm và minh chứng của các mục khác không bị mở lại.
        </p>
      )}
    </>
  );
}

function ReturnNotice({ items, summary }: { items: FeedbackItem[]; summary: SupplementSummary }) {
  const returnedAt = items.flatMap(({ feedbacks }) => getLastReturn(feedbacks)?.createdAt.getTime() ?? []);
  return (
    <div className="mb-6 rounded-xl bg-danger-soft px-6 py-4 text-sm">
      {returnedAt.length > 0 && (
        <p className="font-semibold text-danger">
          Đoàn trường trả lại hồ sơ ngày {formatDay(new Date(Math.max(...returnedAt)))}
        </p>
      )}
      <p className="mt-1">
        {countOpenSupplements(summary) > 0
          ? "Bổ sung các mục bên dưới, xem lại điểm tự chấm rồi bấm Gửi lại hồ sơ. Các mục khác giữ nguyên."
          : "Các mục bên dưới đã hết hạn bổ sung nên không gửi lại được."}
      </p>
    </div>
  );
}

function FeedbackSection({ title, items }: { title: string; items: FeedbackItem[] }) {
  if (items.length === 0) return null;
  return (
    <section className="mb-6">
      <h2 className="mb-3 font-bold">{title}</h2>
      <ul className="space-y-4">
        {items.map((item) => (
          <li key={item.condition.code}>
            <FeedbackCard item={item} state={getSupplementState(item)} />
          </li>
        ))}
      </ul>
    </section>
  );
}
