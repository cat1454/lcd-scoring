import type { Role } from "@/config/navigation";

import type { DossierSending } from "../types";
import { formatDay } from "./format";
import { type FeedbackItem, getSupplementState, hasOpenSupplement, summarizeSupplements } from "./supplement";

export interface HistoryStep {
  /** Bên thực hiện, quyết định màu của bước. */
  actor: Role;
  /** Không có là bước chưa làm. */
  at?: Date;
  label: string;
}

type PastStep = HistoryStep & { at: Date };

const byTime = (a: { at: Date }, b: { at: Date }) => a.at.getTime() - b.at.getTime();

function listSendings(sendings: DossierSending[]): PastStep[] {
  return sendings.flatMap(({ round, submittedAt, withdrawnAt }): PastStep[] => [
    { actor: "lcd", at: submittedAt, label: `Gửi hồ sơ lần ${round}` },
    ...(withdrawnAt ? [{ actor: "lcd" as const, at: withdrawnAt, label: "Rút hồ sơ" }] : []),
  ]);
}

/** Các mục trả lại trong cùng một ngày là một bước, trừ khi ở giữa đã có lần gửi. */
function listReturns(items: FeedbackItem[], sendings: DossierSending[]): PastStep[] {
  const returns = items.flatMap(({ condition, feedbacks }) =>
    feedbacks
      .filter(({ supplementDeadline }) => supplementDeadline)
      .map(({ createdAt }) => ({ code: condition.code, at: createdAt })),
  );
  const groups = Map.groupBy(returns.sort(byTime), ({ at }) => {
    const sentBefore = sendings.filter(({ submittedAt }) => submittedAt < at).length;
    return `${formatDay(at)} ${sentBefore}`;
  });
  return [...groups.values()].map((group) => ({
    actor: "doan-truong",
    at: group[0].at,
    label: `Đoàn trường trả lại ${new Set(group.map(({ code }) => code)).size} mục`,
  }));
}

/** Phần đã bổ sung mà chưa gửi lại, tính ở bản sửa mới nhất. */
function listSupplements(items: FeedbackItem[]): PastStep[] {
  const { returned, supplemented } = summarizeSupplements(items.map(getSupplementState));
  const lastDraft = items
    .filter((item) => getSupplementState(item) === "supplemented")
    .flatMap(({ condition: { draftedAt } }) => (draftedAt ? [{ at: draftedAt }] : []))
    .sort(byTime)
    .at(-1);
  return lastDraft ? [{ actor: "lcd", at: lastDraft.at, label: `Bổ sung ${supplemented} / ${returned} mục` }] : [];
}

export function buildHistory(sendings: DossierSending[], items: FeedbackItem[]): HistoryStep[] {
  const past = [...listSendings(sendings), ...listReturns(items, sendings), ...listSupplements(items)].sort(byTime);
  const canSupplement = hasOpenSupplement(summarizeSupplements(items.map(getSupplementState)));
  return canSupplement ? [...past, { actor: "lcd", label: "Gửi lại hồ sơ" }] : past;
}
