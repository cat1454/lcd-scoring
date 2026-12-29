import { SAMPLE_CRITERIA } from "./sample-data";
import type { Criterion } from "./types";

/**
 * Bộ tiêu chí kèm phần kê khai của LCĐ.
 * Đang trả dữ liệu giả; có CSDL và đăng nhập (#10, #13) thì chỉ thay phần thân hàm,
 * và phải lấy LCĐ từ phiên đăng nhập ở máy chủ.
 */
export async function getCriteriaWithEntries(): Promise<Criterion[]> {
  return SAMPLE_CRITERIA;
}
