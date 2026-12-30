"use client";

import { Check, Download } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { StatusBadge } from "@/components/ui/status-badge";
import { Textarea } from "@/components/ui/textarea";

import type { FinalizedCriteriaSet } from "../criteria-sets";
import { formatDateTime } from "../format";
import { CriteriaOverview } from "./criteria-overview";
import { FilePicker } from "./file-picker";
import { IssueTable } from "./issue-table";
import { useCriteriaImport, type Selection } from "./use-criteria-import";

const TEMPLATE_URL = "/Bo_tieu_chi_LCD_2026-2027_kem_cau_hinh.xlsx";
const ERROR_ID = "thang-diem-loi";
const REASON_ID = "ly-do-chot";
const HAS_DOSSIERS = "Đã có Liên chi đoàn mở hồ sơ trong năm học này nên không chốt được phiên bản mới.";

export function CriteriaImport({ latest }: { latest: FinalizedCriteriaSet | null }) {
  const { selection, reason, setReason, error, isPending, selectFile, finalize } = useCriteriaImport();

  const preview = selection?.preview.ok ? selection.preview : null;
  const isBlocked = preview?.status.hasDossiers === true;
  const currentVersion = isBlocked ? null : (preview?.status.currentVersion ?? null);
  const message = error ?? (isBlocked ? HAS_DOSSIERS : undefined);

  return (
    <>
      <PageHeader
        title="Chốt thang điểm"
        description="Bước 1 · nhập Bộ tiêu chí từ Excel, kiểm tra rồi chốt cho cả năm học"
        actions={
          <div className="flex gap-3">
            <a href={TEMPLATE_URL} download className={buttonVariants({ variant: "outline" })}>
              <Download className="size-4" aria-hidden /> Tải file mẫu
            </a>
            <Button disabled={!preview || isBlocked || isPending} onClick={finalize}>
              <Check className="size-4" aria-hidden /> Chốt thang điểm
            </Button>
          </div>
        }
      />
      <FilePicker
        {...describeFile(selection, latest, isPending)}
        buttonLabel={selection ? "Đổi file" : "Chọn file"}
        disabled={isPending}
        onSelect={selectFile}
      />
      {currentVersion !== null && (
        <Field className="mb-6">
          <FieldLabel htmlFor={REASON_ID}>
            Lý do chốt phiên bản {currentVersion + 1} thay phiên bản {currentVersion}
          </FieldLabel>
          <Textarea id={REASON_ID} value={reason} aria-describedby={ERROR_ID} onChange={(event) => setReason(event.target.value)} />
        </Field>
      )}
      <FieldError id={ERROR_ID} className="mb-6">{message}</FieldError>
      <Content selection={selection} latest={latest} />
    </>
  );
}

function Content({ selection, latest }: { selection: Selection | null; latest: FinalizedCriteriaSet | null }) {
  const preview = selection?.preview;
  if (preview?.ok) {
    return (
      <CriteriaOverview
        title="Xem trước Bộ tiêu chí"
        summary={preview.summary}
        note="Sau khi chốt, Liên chi đoàn bắt đầu kê khai. Bản đã chốt không sửa được; chỉ chốt được phiên bản mới khi chưa Liên chi đoàn nào mở hồ sơ."
      />
    );
  }
  if (preview) return preview.issues ? <IssueTable issues={preview.issues} /> : null;
  if (latest) {
    return (
      <CriteriaOverview
        title="Bộ tiêu chí đang dùng"
        summary={latest.summary}
        note="Bản đã chốt không sửa được. Muốn đổi, chọn file mới để chốt phiên bản mới khi chưa Liên chi đoàn nào mở hồ sơ."
      />
    );
  }
  return (
    <p className="rounded-xl border border-dashed px-6 py-12 text-center text-sm text-muted-foreground">
      Chưa có bộ tiêu chí nào được chốt. Tải file mẫu, điền rồi chọn file để xem trước.
    </p>
  );
}

function describeFile(selection: Selection | null, latest: FinalizedCriteriaSet | null, isPending: boolean) {
  if (isPending) return { title: selection?.file.name ?? "File Excel bộ tiêu chí", description: "Đang xử lý…" };
  if (selection) {
    return selection.preview.ok
      ? { title: selection.file.name, description: "Đã đọc xong, chưa chốt", badge: <StatusBadge tone="success">Đọc thành công</StatusBadge> }
      : { title: selection.file.name, description: "Chưa dùng được file này", badge: <StatusBadge tone="danger">Có lỗi</StatusBadge> };
  }
  if (latest) {
    return {
      title: latest.sourceFileName ?? "Bộ tiêu chí",
      description: `Chốt lúc ${formatDateTime(latest.finalizedAt)}`,
      badge: <StatusBadge tone="info">Đã chốt · phiên bản {latest.version}</StatusBadge>,
    };
  }
  return { title: "Chưa chọn file", description: "File .xlsx theo file mẫu, tối đa 900 KB" };
}
