import { ClipboardCheck } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 px-6 py-16">
      <div className="flex items-center gap-3 text-primary">
        <ClipboardCheck className="size-8" aria-hidden />
        <span className="text-sm font-medium uppercase tracking-wide">Đoàn trường</span>
      </div>
      <h1 className="text-3xl font-semibold">Hệ thống chấm điểm Liên chi đoàn</h1>
      <p className="text-muted-foreground">
        Khung dự án đang dựng. Các màn hình đăng nhập, kê khai, thẩm định và xếp loại
        sẽ được làm theo tài liệu trong thư mục <code>docs/</code> của repo.
      </p>
      <div>
        <Button disabled>Đăng nhập (chưa có)</Button>
      </div>
    </main>
  );
}
