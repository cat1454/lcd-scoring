import type { Metadata } from "next";

import { LoginScreen } from "@/modules/auth";

export const metadata: Metadata = { title: "Đăng nhập" };

export default function LoginPage() {
  return <LoginScreen />;
}
