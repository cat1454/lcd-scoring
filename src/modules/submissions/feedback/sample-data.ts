import { findCondition, type LocatedCondition } from "../completeness";
import { SAMPLE_CRITERIA } from "../sample-data";
import type { FeedbackItem } from "./supplement";

/**
 * Phản hồi giả cho màn LCĐ, đủ các ca: đã bổ sung, chưa bổ sung, quá hạn, chỉ để đọc.
 * Phần kê khai hiện tại lấy từ SAMPLE_CRITERIA để khớp với màn Kê khai.
 */
function locate(code: string): LocatedCondition {
  const located = findCondition(SAMPLE_CRITERIA, code);
  if (!located) throw new Error(`Dữ liệu mẫu thiếu điều kiện ${code}`);
  return located;
}

const POSTS = locate("TC1.ND1.1");
const RESOLUTION = locate("TC1.ND2.1");
const RED_ADDRESS = locate("TC1.ND3.1");
const FOOTBALL = locate("TC3.ND11.2");

const RETURNED_AT = new Date("2026-12-22T09:30:00+07:00");
const SUPPLEMENT_DEADLINE = new Date("2027-03-31T23:59:59.999+07:00");

export const SAMPLE_SUBMITTED_AT: Date[] = [new Date("2026-12-18T15:00:00+07:00")];

export const SAMPLE_FEEDBACK: FeedbackItem[] = [
  {
    ...POSTS,
    status: "needs_supplement",
    content: "Bài 4 và bài 5 chưa có logo Đoàn. Đăng lại hoặc thay bài khác.",
    createdAt: RETURNED_AT,
    supplementDeadline: SUPPLEMENT_DEADLINE,
    submittedEntry: {
      ...POSTS.condition.entry,
      activities: POSTS.condition.entry.activities.map((post, index) =>
        index < 3 ? post : { ...post, name: `${post.name} (bản chưa có logo)`, postUrl: `${post.postUrl}-cu` },
      ),
    },
    draftedAt: new Date("2026-12-24T20:15:00+07:00"),
  },
  {
    ...RESOLUTION,
    status: "needs_supplement",
    content: "Ảnh tổng hợp mới có 3 chi đoàn. Bổ sung ảnh của các chi đoàn còn lại.",
    createdAt: RETURNED_AT,
    supplementDeadline: new Date("2026-12-28T23:59:59.999+07:00"),
    submittedEntry: RESOLUTION.condition.entry,
  },
  {
    ...RED_ADDRESS,
    status: "submitted",
    content: "Minh chứng đầy đủ. Lần sau ghi thêm số đoàn viên tham gia trong báo cáo.",
    createdAt: RETURNED_AT,
    submittedEntry: RED_ADDRESS.condition.entry,
  },
  {
    ...FOOTBALL,
    status: "needs_supplement",
    content: "Thư mục mới có kế hoạch, thiếu báo cáo tổng kết của giải.",
    createdAt: RETURNED_AT,
    supplementDeadline: SUPPLEMENT_DEADLINE,
    submittedEntry: FOOTBALL.condition.entry,
  },
];
