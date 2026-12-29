import type { Role } from "./navigation";

/** Dữ liệu mẫu cho khung giao diện. Thay bằng kỳ đánh giá khi có. */
export const SAMPLE_YEARS = ["2026–2027"];

/** Bước đang làm trong 5 bước, đếm từ 1. */
export const SAMPLE_CURRENT_STEPS: Record<Role, number> = {
  "doan-truong": 4,
  lcd: 2,
};
