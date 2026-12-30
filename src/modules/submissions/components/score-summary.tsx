import { useId } from "react";
import { Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { cn } from "@/lib/utils";

import type { CheckResult } from "../actions";
import { countProgress, sumMaxPoints } from "../completeness";
import { type ScoreDraft, sumScores } from "../self-scoring";
import type { Condition } from "../types";

interface ScoreSummaryProps {
  conditions: Condition[];
  scores: ScoreDraft;
  /** Số điều kiện chưa nhập điểm hoặc điểm sai. */
  invalidCount: number;
  showsErrors: boolean;
  boardConfirmed: boolean;
  confirmationError?: string;
  result?: CheckResult;
  isPending: boolean;
  onConfirmChange: (confirmed: boolean) => void;
  onSubmit: () => void;
}

export function ScoreSummary({ conditions, scores, invalidCount, showsErrors, ...props }: ScoreSummaryProps) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="space-y-4 rounded-xl border px-5 py-5 text-sm lg:sticky lg:top-6">
      <ScoreTotals titleId={titleId} conditions={conditions} scores={scores} />
      {invalidCount > 0 && (
        <p className={cn(showsErrors ? "text-danger" : "text-muted-foreground")}>
          Còn {invalidCount} điều kiện cần nhập điểm trước khi gửi.
        </p>
      )}
      <ConfirmationField
        checked={props.boardConfirmed}
        error={props.confirmationError}
        onChange={props.onConfirmChange}
      />
      <div>
        <Button type="button" size="lg" className="w-full" disabled={props.isPending} onClick={props.onSubmit}>
          <Send className="size-4" aria-hidden />
          {props.isPending ? "Đang kiểm tra…" : "Gửi lên Đoàn trường"}
        </Button>
        <ResultNotice result={props.result} />
      </div>
      <p className="text-muted-foreground">
        Bản thử: chưa lưu và chưa gửi thật. Tải lại hoặc rời trang thì điểm vừa nhập sẽ mất.
      </p>
    </section>
  );
}

function ScoreTotals({ titleId, conditions, scores }: Pick<ScoreSummaryProps, "conditions" | "scores"> & { titleId: string }) {
  const selfScored = conditions.filter((condition) => condition.requiresDeclaration);
  const schoolScored = conditions.filter((condition) => !condition.requiresDeclaration);
  const { completed, total } = countProgress(conditions);

  return (
    <>
      <div>
        <h2 id={titleId} className="text-muted-foreground">
          Tổng tự chấm
        </h2>
        <p className="text-base text-muted-foreground">
          <span className="text-4xl font-bold text-foreground">{sumScores(conditions, scores)}</span> /{" "}
          {sumMaxPoints(selfScored)} điểm
        </p>
      </div>
      <dl className="space-y-2 border-t pt-4">
        {schoolScored.length > 0 && (
          <SummaryLine label="Đoàn trường chấm" value={`tối đa ${sumMaxPoints(schoolScored)} điểm`} />
        )}
        <SummaryLine label="Đã kê khai đủ" value={`${completed} / ${total} điều kiện`} />
      </dl>
      {completed < total && (
        <div className="rounded-lg bg-warning-soft px-4 py-3">
          <p className="font-semibold text-warning">{total - completed} điều kiện chưa đủ minh chứng</p>
          <p>Vẫn gửi được, các điều kiện đó tính 0 điểm.</p>
        </div>
      )}
    </>
  );
}

function ResultNotice({ result }: Pick<ScoreSummaryProps, "result">) {
  return (
    <div aria-live="polite">
      {result?.ok && (
        <p className="mt-4 rounded-lg bg-info-soft px-4 py-3 text-info">
          Dữ liệu hợp lệ. Đây là bản thử nên hồ sơ chưa được gửi lên Đoàn trường.
        </p>
      )}
      {result && !result.ok && (
        <FieldError className="mt-4 rounded-lg bg-danger-soft px-4 py-3">{result.error}</FieldError>
      )}
    </div>
  );
}

function SummaryLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-semibold">{value}</dd>
    </div>
  );
}

interface ConfirmationFieldProps {
  checked: boolean;
  error?: string;
  onChange: (checked: boolean) => void;
}

function ConfirmationField({ checked, error, onChange }: ConfirmationFieldProps) {
  const errorId = useId();
  return (
    <div>
      <label className="flex cursor-pointer items-start gap-2.5">
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error && errorId}
          className="mt-0.5 size-4 shrink-0 accent-primary outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        />
        Ban Chấp hành Liên chi đoàn đã họp xét điểm tự chấm
      </label>
      <FieldError id={errorId} className="mt-1.5">
        {error}
      </FieldError>
    </div>
  );
}
