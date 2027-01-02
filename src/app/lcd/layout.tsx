import { Suspense } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { requirePageUser, signOutAction } from "@/modules/auth";
import { countPendingSupplements, getDossierOverview } from "@/modules/submissions";

export default function LcdLayout({ children }: LayoutProps<"/lcd">) {
  return (
    <Suspense fallback={null}>
      <LcdShell>{children}</LcdShell>
    </Suspense>
  );
}

async function LcdShell({ children }: Pick<LayoutProps<"/lcd">, "children">) {
  const user = await requirePageUser("lcd");
  const [overview, pendingSupplements] = await Promise.all([
    getDossierOverview(user.unitId),
    countPendingSupplements(user.unitId),
  ]);
  return (
    <AppShell
      role={user.role}
      accountName={user.displayName}
      unitId={user.unitId}
      {...overview}
      signOutAction={signOutAction}
      navCounts={{ "/lcd/phan-hoi": pendingSupplements }}
    >
      {children}
    </AppShell>
  );
}
