import Link from "next/link";

import { PageHeader } from "@/components/layout/page-header";
import { buttonVariants } from "@/components/ui/button";
import { requirePageUser } from "@/modules/auth";

import { listActivityUsages } from "../activity-warnings";
import { findCondition, getRequiredEvidence, listItems } from "../completeness";
import { getEvidenceLabel } from "../evidence-labels";
import { ReturnNote } from "../feedback/return-note";
import { getItemHeading } from "../item-label";
import { getDossierContents, getDriveFolderUrl } from "../queries";
import type { Condition, Criterion } from "../types";
import { CriteriaNotReady } from "./criteria-not-ready";
import { DeclarationForm } from "./declaration-form";
import { RequirementPanel } from "./requirement-panel";

interface DeclarationScreenProps {
  /** Tham số dieu-kien trên đường dẫn. */
  conditionCode: Promise<string | string[] | undefined>;
}

/** Màn kê khai một điều kiện hoặc mục thưởng (wireframe 10). Đặt trong Suspense vì phải chờ tham số trên đường dẫn. */
export async function DeclarationScreen({ conditionCode }: DeclarationScreenProps) {
  const user = await requirePageUser("lcd");
  const [contents, driveFolderUrl, code] = await Promise.all([
    getDossierContents(user.unitId),
    getDriveFolderUrl(user.unitId),
    conditionCode,
  ]);

  if (!contents) {
    return (
      <>
        <PageHeader title="Kê khai hoạt động" />
        <CriteriaNotReady />
      </>
    );
  }

  const { criteria, period } = contents;
  const items = listItems(contents);
  const condition = items.find((item) => item.code === code);
  if (!condition) return <NothingToDeclare message="Không tìm thấy điều kiện này trong bộ tiêu chí." listHref="/lcd" />;

  const review = contents.reviews.get(condition.code);
  const { breadcrumb, listHref } = describePlace(criteria, condition);
  if (!condition.requiresDeclaration) {
    const message = `${getItemHeading(condition)} do Đoàn trường tự chấm, Liên chi đoàn không cần kê khai.`;
    return <NothingToDeclare message={message} listHref={listHref} />;
  }

  return (
    <DeclarationForm
      // Mục vừa bị khóa, hoặc sang năm học mới, thì dựng lại form, bỏ phần đang sửa mà chưa lưu.
      key={`${period.schoolYear} ${condition.code} ${condition.closedReason ?? ""}`}
      condition={condition}
      breadcrumb={breadcrumb}
      listHref={listHref}
      evidenceLabels={getLabels(condition)}
      usages={listActivityUsages(items, condition.code)}
      period={period}
      driveFolder={{ unitName: user.displayName, url: driveFolderUrl }}
    >
      <div className="space-y-6">
        {condition.status === "needs_supplement" && review && (
          <ReturnNote feedbacks={review.feedbacks} isOverdue={Boolean(condition.closedReason)} />
        )}
        <RequirementPanel condition={condition} />
      </div>
    </DeclarationForm>
  );
}

/** Mục thưởng nằm ngoài cây tiêu chí nên quay về màn Tự chấm, nơi mở nó ra. */
function describePlace(criteria: Criterion[], condition: Condition): { breadcrumb: string; listHref: string } {
  const heading = getItemHeading(condition);
  const located = findCondition(criteria, condition.code);
  if (!located) return { breadcrumb: `Điểm thưởng › ${heading}`, listHref: "/lcd/tu-cham" };

  const { criterion, section } = located;
  return {
    breadcrumb: `Bộ tiêu chí › Tiêu chí ${criterion.number} › Nội dung ${section.number} › ${heading}`,
    listHref: `/lcd?${new URLSearchParams({ "tieu-chi": criterion.code })}`,
  };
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
          Về danh sách
        </Link>
      </div>
    </>
  );
}
