import type { Metadata } from "next";

import { NotFoundScreen } from "@/components/layout/not-found-screen";
import { StandaloneStatus } from "@/components/layout/status-screen";

export const metadata: Metadata = { title: "Không tìm thấy trang" };

export default function NotFound() {
  return (
    <StandaloneStatus>
      <NotFoundScreen homeHref="/" />
    </StandaloneStatus>
  );
}
