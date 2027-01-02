import { Suspense } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { SAMPLE_CURRENT_STEPS, SAMPLE_YEARS } from "@/config/sample-session";
import { requirePageUser, signOutAction } from "@/modules/auth";

export default function DoanTruongLayout({ children }: LayoutProps<"/doan-truong">) {
  return (
    <Suspense fallback={null}>
      <DoanTruongShell>{children}</DoanTruongShell>
    </Suspense>
  );
}

async function DoanTruongShell({ children }: Pick<LayoutProps<"/doan-truong">, "children">) {
  const user = await requirePageUser("doan-truong");
  return (
    <AppShell
      role={user.role}
      accountName={user.displayName}
      years={SAMPLE_YEARS}
      currentStep={SAMPLE_CURRENT_STEPS["doan-truong"]}
      signOutAction={signOutAction}
    >
      {children}
    </AppShell>
  );
}
