import type { Metadata } from "next";

import { LcdAccountsScreen } from "@/modules/auth";

export const metadata: Metadata = { title: "Tài khoản LCĐ" };

export default function AccountsPage() {
  return <LcdAccountsScreen />;
}
