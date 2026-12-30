import { StatusBadge } from "@/components/ui/status-badge";

import type { DeclarationState } from "../completeness";

export function DeclarationBadge({ state }: { state: DeclarationState }) {
  switch (state.status) {
    case "school_scored":
      return <StatusBadge tone="neutral">Đoàn trường tự chấm</StatusBadge>;
    case "missing":
      return <StatusBadge tone="warning">Chưa có</StatusBadge>;
    case "partial":
      return <StatusBadge tone="warning">Còn thiếu</StatusBadge>;
    case "complete":
      return <StatusBadge tone="success">Đã có · {describeComplete(state)}</StatusBadge>;
  }
}

function describeComplete(state: Extract<DeclarationState, { status: "complete" }>): string {
  switch (state.basis) {
    case "links":
      return `${state.count} link`;
    case "activities":
      return `${state.count} hoạt động`;
    case "no_evidence_needed":
      return "không cần minh chứng";
  }
}
