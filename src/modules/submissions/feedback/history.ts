import type { Role } from "@/config/navigation";

import { formatDay } from "./format";
import { type FeedbackItem, hasOpenSupplement, summarizeSupplements, type SupplementState } from "./supplement";

export interface HistoryStep {
  /** Bên thực hiện, quyết định màu của bước. */
  actor: Role;
  /** Không có là bước chưa làm. */
  at?: Date;
  label: string;
}

export type ReviewedFeedback = Pick<FeedbackItem, "createdAt" | "supplementDeadline" | "draftedAt"> & {
  state: SupplementState;
};

type PastStep = HistoryStep & { at: Date };

const byTime = (a: { at: Date }, b: { at: Date }) => a.at.getTime() - b.at.getTime();

function listSendings(submittedAt: Date[]): PastStep[] {
  return submittedAt
    .map((at): PastStep => ({ actor: "lcd", at, label: "Gửi lại hồ sơ" }))
    .sort(byTime)
    .map((step, index) => (index === 0 ? { ...step, label: "Gửi hồ sơ lên Đoàn trường" } : step));
}

/** Các điều kiện trả lại trong cùng một ngày là một bước. */
function listReturns(feedback: ReviewedFeedback[]): PastStep[] {
  const days = Map.groupBy(
    feedback.filter(({ supplementDeadline }) => supplementDeadline).map(({ createdAt }) => createdAt),
    formatDay,
  );
  return [...days.values()].map((times) => ({
    actor: "doan-truong",
    at: times[0],
    label: `Đoàn trường trả lại ${times.length} điều kiện`,
  }));
}

/** Phần đã bổ sung mà chưa gửi lại, tính ở lần sửa gần nhất. */
function listSupplements(feedback: ReviewedFeedback[]): PastStep[] {
  const { returned, supplemented } = summarizeSupplements(feedback.map(({ state }) => state));
  const [lastDraft] = feedback
    .flatMap(({ state, draftedAt }) => (state === "supplemented" && draftedAt ? [{ at: draftedAt }] : []))
    .sort(byTime)
    .reverse();
  return lastDraft ? [{ actor: "lcd", at: lastDraft.at, label: `Bổ sung ${supplemented} / ${returned} điều kiện` }] : [];
}

/** `submittedAt` là các lần gửi chưa rút. */
export function buildHistory(submittedAt: Date[], feedback: ReviewedFeedback[]): HistoryStep[] {
  const past = [...listSendings(submittedAt), ...listReturns(feedback), ...listSupplements(feedback)].sort(byTime);
  const canSupplement = hasOpenSupplement(summarizeSupplements(feedback.map(({ state }) => state)));
  return canSupplement ? [...past, { actor: "lcd", label: "Gửi lại hồ sơ" }] : past;
}
