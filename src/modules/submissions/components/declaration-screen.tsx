import Link from "next/link";

import { PageHeader } from "@/components/layout/page-header";
import { buttonVariants } from "@/components/ui/button";
import { requirePageUser } from "@/modules/auth";

import { listActivityUsages } from "../activity-warnings";
import { findCondition, getRequiredEvidence } from "../completeness";
import { getEvidenceLabel } from "../evidence-labels";
import { getActivityPeriod, getCriteriaWithEntries, getDriveFolderUrl } from "../queries";
import type { Condition } from "../types";
import { DeclarationForm } from "./declaration-form";
import { RequirementPanel } from "./requirement-panel";

interface DeclarationScreenProps {
  /** Tham số dieu-kien trên đường dẫn. */
  conditionCode: Promise<string | string[] | undefined>;
}

/** Màn kê khai một điều kiện (wireframe 10). Đặt trong Suspense vì phải chờ tham số trên đường dẫn. */
export async function DeclarationScreen({ conditionCode }: DeclarationScreenProps) {
  const user = await requirePageUser("lcd");
  const [criteria, period, driveFolderUrl, code] = await Promise.all([
    getCriteriaWithEntries(),
    getActivityPeriod(),
    getDriveFolderUrl(user.unitId),
    conditionCode,
  ]);

  const located = findCondition(criteria, code);
  if (!located) return <NothingToDeclare message="Không tìm thấy điều kiện này trong bộ tiêu chí." listHref="/lcd" />;

  const { criterion, section, condition } = located;
  const listHref = `/lcd?${new URLSearchParams({ "tieu-chi": criterion.code })}`;
  if (!condition.requiresDeclaration) {
    const message = `Điều kiện ${condition.number} do Đoàn trường tự chấm, Liên chi đoàn không cần kê khai.`;
    return <NothingToDeclare message={message} listHref={listHref} />;
  }

  return (
    <DeclarationForm
      key={condition.code}
      condition={condition}
      breadcrumb={`Bộ tiêu chí › Tiêu chí ${criterion.number} › Nội dung ${section.number} › Điều kiện ${condition.number}`}
      listHref={listHref}
      evidenceLabels={getLabels(condition)}
      usages={listActivityUsages(criteria, condition.code)}
      period={period}
      driveFolder={{ unitName: user.displayName, url: driveFolderUrl }}
    >
      <RequirementPanel condition={condition} />
    </DeclarationForm>
  );
}

/** Tên mọi loại minh chứng của điều kiện, ở mọi hình thức. */
function getLabels(condition: Condition): Record<string, string> {
  const modes = condition.modes ? Object.keys(condition.modes) : [undefined];
  const codes = modes.flatMap((mode) => getRequiredEvidence(condition, mode) ?? []);
  return Object.fromEntries(codes.map((code) => [code, getEvidenceLabel(code)]));
}

function NothingToDeclare({ message, listHref }: { message: string; listHref: string }) {
  return (
    <>
      <PageHeader title="Kê khai hoạt động" />
      <div className="rounded-xl border border-dashed px-6 py-12 text-center text-sm text-muted-foreground">
        <p className="mb-4">{message}</p>
        <Link href={listHref} className={buttonVariants({ variant: "outline" })}>
          Về danh sách điều kiện
        </Link>
      </div>
    </>
  );
}
