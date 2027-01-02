import { STEPS } from "@/components/layout/step-bar";

/** Vượt qua bước cuối: cả 5 bước đã xong. */
export const ALL_STEPS_DONE = STEPS.length + 1;

export interface PeriodProgress {
  hasFinalizedCriteria: boolean;
  /** Đoàn trường đã công bố xếp loại của kỳ. */
  isPublished: boolean;
  /** Có ít nhất một đơn vị có lần gửi chưa rút. */
  hasActiveSubmission: boolean;
  /** Không còn mục nào thiếu điểm chính thức. */
  isReadyToPublish: boolean;
}

/** Bước đang làm ở phía Đoàn trường, xét từ trên xuống lấy dòng đúng đầu tiên. */
export function getCurrentStep(progress: PeriodProgress): number {
  if (!progress.hasFinalizedCriteria) return 1;
  if (progress.isPublished) return ALL_STEPS_DONE;
  if (!progress.hasActiveSubmission) return 2;
  if (progress.isReadyToPublish) return 5;
  return 4;
}
