import { Suspense } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { SAMPLE_CURRENT_STEPS, SAMPLE_YEARS } from "@/config/sample-session";
import { requirePageUser, signOutAction } from "@/modules/auth";
import { countPendingSupplements } from "@/modules/submissions";

export default function LcdLayout({ children }: LayoutProps<"/lcd">) {
  return (
    <Suspense fallback={null}>
      <LcdShell>{children}</LcdShell>
    </Suspense>
  );
}

async function LcdShell({ children }: Pick<LayoutProps<"/lcd">, "children">) {
  const user = await requirePageUser("lcd");
  return (
    <AppShell
      role={user.role}
      accountName={user.displayName}
      unitId={user.unitId}
      years={SAMPLE_YEARS}
      currentStep={SAMPLE_CURRENT_STEPS.lcd}
      signOutAction={signOutAction}
      navCounts={{ "/lcd/phan-hoi": await countPendingSupplements(user.unitId) }}
    >
      {children}
    </AppShell>
  );
}
