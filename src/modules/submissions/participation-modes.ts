const MODE_LABELS: Record<string, string> = {
  self_organized: "Liên chi đoàn tự tổ chức",
  participation: "Tham gia hoạt động của Đoàn trường",
};

/** Mã hình thức do cấu hình đặt; mã chưa có tên vẫn hiện kèm mã. */
export function getModeLabel(mode: string): string {
  return Object.hasOwn(MODE_LABELS, mode) ? MODE_LABELS[mode] : `Hình thức chưa có tên (${mode})`;
}
