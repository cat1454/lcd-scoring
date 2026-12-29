import { useState, useTransition } from "react";

import { finalizeCriteriaAction, previewCriteriaAction, type PreviewResult } from "../actions";
import { FILE_TOO_LARGE, MAX_FILE_BYTES } from "../file-limits";

export interface Selection {
  file: File;
  preview: PreviewResult;
}

/** Trạng thái chọn file, xem trước và chốt. */
export function useCriteriaImport() {
  const [selection, setSelection] = useState<Selection | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  /** Mất mạng hoặc máy chủ không trả lời thì báo tại chỗ, không làm hỏng cả trang. */
  const run = (task: () => Promise<void>) => {
    setError(undefined);
    startTransition(async () => {
      try {
        await task();
      } catch (cause) {
        console.error(cause);
        setError("Không gửi được file. Kiểm tra mạng rồi thử lại.");
      }
    });
  };

  const showPreview = async (file: File) => {
    const preview = await previewCriteriaAction(toFormData(file));
    setSelection({ file, preview });
    return preview;
  };

  const selectFile = (picked: File) => {
    // Bỏ file cũ ngay, để file mới lỗi thì không chốt nhầm file cũ.
    setSelection(null);
    setReason("");
    if (picked.size > MAX_FILE_BYTES) return setError(FILE_TOO_LARGE);
    run(async () => {
      // Giữ bản sao trong bộ nhớ, để file chốt đúng là file vừa xem dù file trên máy bị sửa.
      const preview = await showPreview(new File([await picked.arrayBuffer()], picked.name));
      if (!preview.ok) setError(preview.error);
    });
  };

  const finalize = () => {
    if (!selection) return;
    run(async () => {
      const result = await finalizeCriteriaAction(toFormData(selection.file, reason));
      if (result.ok) return setSelection(null);
      setError(result.error);
      // Trong lúc xem trước có thể đã có người chốt hoặc LCĐ mở hồ sơ.
      await showPreview(selection.file);
    });
  };

  return { selection, reason, setReason, error, isPending, selectFile, finalize };
}

function toFormData(file: File, reason = ""): FormData {
  const formData = new FormData();
  formData.set("file", file);
  formData.set("reason", reason);
  return formData;
}
