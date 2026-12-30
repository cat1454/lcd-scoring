"use client";

import { FileSpreadsheet } from "lucide-react";
import { useRef, type ReactNode } from "react";

import { Button } from "@/components/ui/button";

interface FilePickerProps {
  title: string;
  description: string;
  badge?: ReactNode;
  buttonLabel: string;
  disabled: boolean;
  onSelect: (file: File) => void;
}

/** Khung chọn file Excel. */
export function FilePicker({ title, description, badge, buttonLabel, disabled, onSelect }: FilePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div className="mb-6 flex items-center gap-4 rounded-xl border border-dashed bg-muted px-5 py-4">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-lg border bg-background text-success">
        <FileSpreadsheet className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold" title={title}>{title}</p>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {badge}
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx"
        aria-label="File Excel bộ tiêu chí"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          // Xóa giá trị để chọn lại được chính file đó sau khi sửa.
          event.target.value = "";
          if (file) onSelect(file);
        }}
      />
      <Button variant="outline" disabled={disabled} onClick={() => inputRef.current?.click()}>
        {buttonLabel}
      </Button>
    </div>
  );
}
