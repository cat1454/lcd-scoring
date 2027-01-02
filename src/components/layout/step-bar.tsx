import type { Role } from "@/config/navigation";
import { cn } from "@/lib/utils";

export const STEPS: { label: string; role: Role }[] = [
  { label: "Chốt thang điểm", role: "doan-truong" },
  { label: "Tổng hợp minh chứng", role: "lcd" },
  { label: "Tự chấm và gửi", role: "lcd" },
  { label: "Thẩm định, chấm điểm", role: "doan-truong" },
  { label: "Công bố xếp loại", role: "doan-truong" },
];

const ROLE_NAMES: Record<Role, string> = { "doan-truong": "Đoàn trường", lcd: "Liên chi đoàn" };

/** Bước này là việc của ai, nói theo góc nhìn của người đang xem. */
export function describeTurn(currentStep: number, viewerRole: Role): { isMine: boolean; text: string } | undefined {
  const step = STEPS[currentStep - 1];
  if (!step) return undefined;
  const isMine = step.role === viewerRole;
  return { isMine, text: isMine ? "Việc của bạn" : `Việc của ${ROLE_NAMES[step.role]}` };
}

interface StepCardProps {
  /** Bước đang làm, đếm từ 1; lớn hơn số bước nghĩa là đã xong cả 5 bước. */
  currentStep: number;
  /** Vai trò của người đang xem, để nói bước này là việc của ai. */
  viewerRole: Role;
}

/** Thẻ bước hiện tại ở cuối menu: đang ở bước mấy và đến lượt ai làm. */
export function StepCard({ currentStep, viewerRole }: StepCardProps) {
  const step = STEPS[currentStep - 1];
  const turn = describeTurn(currentStep, viewerRole);
  if (!step || !turn) return <FinishedCard />;

  return (
    <section aria-label="Bước hiện tại" className="rounded-lg bg-muted p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 whitespace-nowrap">
        <p className="text-xs font-semibold text-muted-foreground">Bước {currentStep} / {STEPS.length}</p>
        <p
          className={cn(
            "rounded-full px-2 py-0.5 text-xs font-semibold",
            turn.isMine ? "bg-primary-soft text-primary-strong" : "bg-background text-muted-foreground",
          )}
        >
          {turn.text}
        </p>
      </div>
      <p className="mt-1.5 text-sm font-bold">{step.label}</p>
      <ol aria-hidden className="mt-2.5 flex gap-1">
        {STEPS.map(({ label }, index) => (
          <li
            key={label}
            className={cn("h-1.5 flex-1 rounded-full", index < currentStep ? "bg-primary" : "bg-border")}
          />
        ))}
      </ol>
    </section>
  );
}

/** Dòng bước hiện tại thu gọn dưới thanh đầu trang ở điện thoại, thay cho thẻ bước nằm trong menu. */
export function StepLine({ currentStep, viewerRole }: StepCardProps) {
  const step = STEPS[currentStep - 1];
  const turn = describeTurn(currentStep, viewerRole);
  return (
    <p className="flex items-center gap-2 border-t bg-muted/60 px-3 py-1.5 text-xs text-muted-foreground">
      {step && turn ? (
        <>
          <span className="shrink-0 font-semibold">
            Bước {currentStep}/{STEPS.length}
          </span>
          <span className="min-w-0 truncate font-semibold text-foreground">{step.label}</span>
          <span className={cn("ml-auto shrink-0", turn.isMine && "font-semibold text-primary-strong")}>{turn.text}</span>
        </>
      ) : (
        <span className="font-semibold">Đã xong cả {STEPS.length} bước</span>
      )}
    </p>
  );
}

function FinishedCard() {
  return (
    <section aria-label="Bước hiện tại" className="rounded-lg bg-muted p-3.5">
      <p className="text-xs font-semibold text-muted-foreground">Đã xong cả {STEPS.length} bước</p>
      <p className="mt-1.5 text-sm font-bold">Đã công bố xếp loại</p>
      <div aria-hidden className="mt-2.5 h-1.5 rounded-full bg-success" />
    </section>
  );
}
