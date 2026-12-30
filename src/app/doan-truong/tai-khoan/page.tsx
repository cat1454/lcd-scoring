import type { Metadata } from "next";

import { LcdAccountsScreen } from "@/modules/auth";

export const metadata: Metadata = { title: "Tài khoản Liên chi đoàn" };

export default function AccountsPage() {
  return <LcdAccountsScreen />;
}
