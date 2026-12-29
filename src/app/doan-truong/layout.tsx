import { AppShell } from "@/components/layout/app-shell";
import { SAMPLE_ACCOUNT_NAMES, SAMPLE_YEARS } from "@/config/sample-session";

export default function DoanTruongLayout({ children }: LayoutProps<"/doan-truong">) {
  return (
    <AppShell role="doan-truong" accountName={SAMPLE_ACCOUNT_NAMES["doan-truong"]} years={SAMPLE_YEARS}>
      {children}
    </AppShell>
  );
}
