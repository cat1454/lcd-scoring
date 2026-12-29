import type { Role } from "./navigation";

/** Dữ liệu mẫu cho khung giao diện. Thay bằng phiên đăng nhập (#10) và kỳ đánh giá khi có. */
export const SAMPLE_ACCOUNT_NAMES: Record<Role, string> = {
  "doan-truong": "Hội đồng thi đua",
  lcd: "LCĐ khoa B",
};

export const SAMPLE_YEARS = ["2026–2027"];

/** Bước đang làm trong 5 bước, đếm từ 1. */
export const SAMPLE_CURRENT_STEPS: Record<Role, number> = {
  "doan-truong": 4,
  lcd: 2,
};
