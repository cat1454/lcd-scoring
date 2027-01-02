import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Không tìm thấy trang" };

/** Đường dẫn không có trong khu vực: báo không tìm thấy mà vẫn giữ khung menu. */
export default function UnknownPage() {
  notFound();
}
