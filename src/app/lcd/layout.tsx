import { AppShell } from "@/components/layout/app-shell";
import { SAMPLE_ACCOUNT_NAMES, SAMPLE_YEARS } from "@/config/sample-session";

export default function LcdLayout({ children }: LayoutProps<"/lcd">) {
  return (
    <AppShell role="lcd" accountName={SAMPLE_ACCOUNT_NAMES["lcd"]} years={SAMPLE_YEARS}>
      {children}
    </AppShell>
  );
}
