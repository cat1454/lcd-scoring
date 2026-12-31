import { useId } from "react";
import { Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { cn } from "@/lib/utils";

import type { CheckResult } from "../actions";
import { countIncompleteBonus, countProgress } from "../completeness";
import {
  BONUS_GROUP_CODE,
  getGroupMaxPoints,
  getSchoolMaxPoints,
  type ScoreGroup,
  sumGroupScores,
} from "../score-groups";
import type { ScoreDraft } from "../self-scoring";

export type ScoreAction = "save" | "submit";

interface ScoreSummaryProps {
  groups: ScoreGroup[];
  scores: ScoreDraft;
  /** Số mục chưa nhập điểm hoặc điểm sai. */
  invalidCount: number;
  showsErrors: boolean;
  boardConfirmed: boolean;
  confirmationError?: string;
  /** Thao tác vừa bấm. */
  action?: ScoreAction;
  result?: CheckResult;
  isPending: boolean;
  onConfirmChange: (confirmed: boolean) => void;
  onSave: () => void;
  onSubmit: () => void;
}

export function ScoreSummary({ groups, scores, invalidCount, showsErrors, ...props }: ScoreSummaryProps) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="space-y-4 rounded-xl border px-5 py-5 text-sm lg:sticky lg:top-6">
      <ScoreTotals titleId={titleId} groups={groups} scores={scores} />
      {invalidCount > 0 && (
        <p className={cn(showsErrors ? "text-danger" : "text-muted-foreground")}>
          Còn {invalidCount} mục cần nhập điểm trước khi gửi.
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
          {props.isPending && props.action === "submit" ? "Đang kiểm tra…" : "Gửi lên Đoàn trường"}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="mt-3 w-full"
          disabled={props.isPending}
          onClick={props.onSave}
        >
          {props.isPending && props.action === "save" ? "Đang lưu…" : "Lưu nháp"}
        </Button>
        <ResultNotice action={props.action} result={props.result} />
      </div>
      <p className="text-muted-foreground">
        Lưu nháp để giữ điểm vừa nhập, còn ô trống vẫn lưu được. Nút gửi đang là bản thử, chưa gửi thật.
      </p>
    </section>
  );
}

function ScoreTotals({ titleId, groups, scores }: Pick<ScoreSummaryProps, "groups" | "scores"> & { titleId: string }) {
  const bonus = groups.find(({ code }) => code === BONUS_GROUP_CODE);
  const criteria = groups.filter((group) => group !== bonus);
  const conditions = criteria.flatMap(({ items }) => items);
  const sumPoints = (selected: ScoreGroup[]) =>
    selected.reduce((total, group) => total + sumGroupScores(group, scores), 0);
  const maxPoints = criteria.reduce((total, group) => total + getGroupMaxPoints(group), 0);
  const schoolMaxPoints = criteria.reduce((total, group) => total + getSchoolMaxPoints(group), 0);
  const schoolMaxBonus = bonus ? getSchoolMaxPoints(bonus) : 0;
  const { completed, total } = countProgress(conditions);
  const incompleteBonus = countIncompleteBonus(bonus?.items ?? []);

  return (
    <>
      <div>
        <h2 id={titleId} className="text-muted-foreground">
          Tổng tự chấm
        </h2>
        <p className="text-base text-muted-foreground">
          <span className="text-4xl font-bold text-foreground">{sumPoints(groups)}</span> điểm
        </p>
      </div>
      <dl className="space-y-2 border-t pt-4">
        <SummaryLine label="Bộ tiêu chí" value={`${sumPoints(criteria)} / ${maxPoints}`} />
        {schoolMaxPoints > 0 && (
          <SummaryLine label="Bộ tiêu chí, Đoàn trường chấm" value={`tối đa ${schoolMaxPoints}`} />
        )}
        {bonus && (
          <SummaryLine label="Điểm thưởng" value={`${sumGroupScores(bonus, scores)} / ${getGroupMaxPoints(bonus)}`} />
        )}
        {schoolMaxBonus > 0 && (
          <SummaryLine label="Điểm thưởng, Đoàn trường chấm" value={`tối đa ${schoolMaxBonus}`} />
        )}
        <SummaryLine label="Đã kê khai đủ" value={`${completed} / ${total} điều kiện`} />
      </dl>
      {completed < total && (
        <div className="rounded-lg bg-warning-soft px-4 py-3">
          <p className="font-semibold text-warning">{total - completed} điều kiện chưa đủ minh chứng</p>
          <p>Vẫn gửi được, các điều kiện đó tính 0 điểm.</p>
        </div>
      )}
      {incompleteBonus > 0 && (
        <div className="rounded-lg bg-warning-soft px-4 py-3">
          <p className="font-semibold text-warning">{incompleteBonus} mục thưởng kê khai chưa đủ minh chứng</p>
          <p>Vẫn gửi được, các mục đó tính 0 điểm.</p>
        </div>
      )}
    </>
  );
}

function ResultNotice({ action, result }: Pick<ScoreSummaryProps, "action" | "result">) {
  return (
    <div aria-live="polite">
      {result?.ok && (
        <p className="mt-4 rounded-lg bg-info-soft px-4 py-3 text-info">
          {action === "save"
            ? "Đã lưu nháp. Hồ sơ chưa được gửi lên Đoàn trường."
            : "Dữ liệu hợp lệ. Đây là bản thử nên hồ sơ chưa được gửi lên Đoàn trường."}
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
