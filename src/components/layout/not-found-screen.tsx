import { SearchX } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

import { StatusScreen } from "./status-screen";

/** Trang không tồn tại. `homeHref` là trang đầu của vai trò, hoặc "/" để hệ thống tự đưa về đúng nơi. */
export function NotFoundScreen({ homeHref }: { homeHref: string }) {
  return (
    <StatusScreen
      icon={SearchX}
      title="Không tìm thấy trang"
      description="Đường dẫn này không có trong hệ thống, hoặc trang đã được đổi chỗ. Bạn dùng menu hoặc quay về trang chính."
      actions={
        <Link href={homeHref} className={buttonVariants()}>
          Về trang chính
        </Link>
      }
    />
  );
}
