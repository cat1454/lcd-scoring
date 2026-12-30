import type { Metadata } from "next";

import { CriteriaScreen } from "@/modules/criteria";

export const metadata: Metadata = { title: "Thang điểm" };

export default function CriteriaPage() {
  return <CriteriaScreen />;
}
