import type { Metadata } from "next";

import { NotFoundScreen } from "@/components/layout/not-found-screen";

export const metadata: Metadata = { title: "Không tìm thấy trang" };

export default function AreaNotFound() {
  return <NotFoundScreen homeHref="/doan-truong" />;
}
