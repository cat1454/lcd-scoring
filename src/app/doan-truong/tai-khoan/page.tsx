import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { PendingScreen } from "@/components/layout/pending-screen";

export const metadata: Metadata = { title: "Tài khoản LCĐ" };

export default function AccountsPage() {
  return (
    <>
      <PageHeader title="Tài khoản LCĐ" />
      <PendingScreen />
    </>
  );
}
