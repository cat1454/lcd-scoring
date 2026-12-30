import { Folder } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";

export interface DriveFolder {
  unitName: string;
  /** null: Đoàn trường chưa gắn thư mục cho LCĐ. */
  url: string | null;
}

export function DriveFolderCard({ unitName, url }: DriveFolder) {
  return (
    <div className="flex items-center gap-4 rounded-xl border bg-muted px-5 py-4">
      <Folder className="size-6 shrink-0 text-primary" aria-hidden />
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-semibold">Thư mục minh chứng của {unitName}</p>
        <p className="text-muted-foreground">
          {url
            ? "Google Drive của Đoàn trường, đã chia sẻ cho Liên chi đoàn"
            : "Đoàn trường chưa gắn thư mục Drive cho Liên chi đoàn này. Liên hệ Đoàn trường để được gắn."}
        </p>
      </div>
      {url && (
        <a href={url} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline" })}>
          Mở thư mục Drive<span className="sr-only"> (mở tab mới)</span>
        </a>
      )}
    </div>
  );
}
