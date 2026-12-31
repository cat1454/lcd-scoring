/** Hiện thay cho nội dung màn khi chưa có bộ tiêu chí nào được chốt. */
export function CriteriaNotReady() {
  return (
    <p className="rounded-xl border border-dashed px-6 py-12 text-center text-sm text-muted-foreground">
      Đoàn trường chưa chốt bộ tiêu chí cho năm học này.
    </p>
  );
}
