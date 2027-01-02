"use client";

import { TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import { Button, buttonVariants } from "@/components/ui/button";

import { StatusScreen } from "./status-screen";

interface ErrorScreenProps {
  error: unknown;
  /** Hàm `retry` Next.js truyền vào error.tsx: dựng lại phần trang bị lỗi. */
  retry: () => void;
  homeHref: string;
}

/** Mã Next.js gắn cho lỗi ở máy chủ, trùng với dòng trong nhật ký; lỗi ở trình duyệt thì không có. */
export function errorDigest(error: unknown): string | undefined {
  if (!(error instanceof Error) || !("digest" in error)) return undefined;
  return typeof error.digest === "string" && error.digest ? error.digest : undefined;
}

/** Lỗi khi dựng trang. Không hiện nội dung lỗi vì có thể lộ chi tiết máy chủ; chỉ hiện mã để tra nhật ký. */
export function ErrorScreen({ error, retry, homeHref }: ErrorScreenProps) {
  const digest = errorDigest(error);

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusScreen
      icon={TriangleAlert}
      title="Chưa tải được trang"
      description={`Hệ thống đang gặp lỗi. Dữ liệu đã lưu không bị mất. Bạn thử lại sau ít phút. Nếu vẫn lỗi, hãy báo Đoàn trường${digest ? " kèm mã lỗi bên dưới" : ""}.`}
      actions={
        <>
          <Button onClick={retry}>Thử lại</Button>
          <Link href={homeHref} className={buttonVariants({ variant: "outline" })}>
            Về trang chính
          </Link>
        </>
      }
      note={digest && <>Mã lỗi: {digest}</>}
    />
  );
}
