import { findCondition, listItems } from "../completeness";
import type { DossierContents } from "../dossier-contents";
import { getItemHeading } from "../item-label";
import { getDossierContents } from "../queries";
import type { Condition, DossierSending } from "../types";
import { countOpenSupplements, type FeedbackItem, getSupplementState, summarizeSupplements } from "./supplement";

export interface DossierFeedback {
  /** Các mục có phản hồi, theo thứ tự bộ tiêu chí, mục thưởng ở cuối. */
  items: FeedbackItem[];
  sendings: DossierSending[];
  /** Không có là Đoàn trường chưa chốt bộ tiêu chí. */
  schoolYear?: string;
}

/** `unitId` lấy từ phiên đăng nhập, không nhận từ trình duyệt. */
export async function getFeedback(unitId: string): Promise<DossierFeedback> {
  const contents = await getDossierContents(unitId);
  if (!contents) return { items: [], sendings: [] };
  const items = listItems(contents).flatMap((condition) => {
    const review = contents.reviews.get(condition.code);
    return review ? [{ ...review, condition, place: describePlace(contents, condition) }] : [];
  });
  return { items, sendings: contents.sendings, schoolYear: contents.period.schoolYear };
}

function describePlace({ criteria }: DossierContents, condition: Condition): string {
  const located = findCondition(criteria, condition.code);
  const group = located
    ? `Tiêu chí ${located.criterion.number} · Nội dung ${located.section.number}`
    : "Điểm thưởng";
  return `${group} · ${getItemHeading(condition)}`;
}

/** Số mục còn phải bổ sung hoặc đã bổ sung mà chưa gửi lại, hiện trên menu. */
export async function countPendingSupplements(unitId: string): Promise<number> {
  const { items } = await getFeedback(unitId);
  return countOpenSupplements(summarizeSupplements(items.map(getSupplementState)));
}
