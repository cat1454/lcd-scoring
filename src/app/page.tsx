import { Suspense } from "react";

import { redirectToHome } from "@/modules/auth";

export default function RootPage() {
  return (
    <Suspense fallback={null}>
      <HomeRedirect />
    </Suspense>
  );
}

async function HomeRedirect() {
  return redirectToHome();
}
