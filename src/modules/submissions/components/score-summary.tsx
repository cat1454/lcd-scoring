import { useId } from "react";
import Link from "next/link";
import { Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { cn } from "@/lib/utils";

import type { SaveScoresResult, SubmitResult, WithdrawResult } from "../actions";
import { countIncompleteBonus, countProgress } from "../completeness";
import { type DossierStatus, RESULTS_PUBLISHED } from "../dossier-status";
import {
  BONUS_GROUP_CODE,
  getGroupMaxPoints,
  getSchoolMaxPoints,
  type ScoreGroup,
  sumGroupScores,
} from "../score-groups";
import { checkSendable, type ScoreDraft } from "../self-scoring";
import type { WithdrawalState } from "../types";
import { DossierStatusLine } from "./processing-badges";
import { WithdrawPanel } from "./withdraw-panel";

/** Thao tác vừa bấm; chưa có `result` là đang chờ máy chủ. */
export type LastAction =
  | { action: "save"; result?: SaveScoresResult }
  | { action: "submit"; result?: SubmitResult }
  | { action: "withdraw"; result?: WithdrawResult };

interface ScoreSummaryProps {
  status: DossierStatus;
  isPastDeadline: boolean;
  /** Đoàn trường đã công bố xếp loại: chỉ còn xem. */
  isPublished: boolean;
  submissionDeadline: Date;
  /** Không có là hồ sơ chưa gửi hoặc đã rút. */
  withdrawal?: WithdrawalState;
  groups: ScoreGroup[];
  scores: ScoreDraft;
  /** Số mục chưa nhập điểm hoặc điểm sai. */
  invalidCount: number;
  showsErrors: boolean;
  boardConfirmed: boolean;
  confirmationError?: string;
  lastAction?: LastAction;
  isPending: boolean;
  onConfirmChange: (confirmed: boolean) => void;
  onSave: () => void;
  onSubmit: () => void;
  onWithdraw: (reason: string) => void;
}

export function ScoreSummary({
  status, isPastDeadline, isPublished, groups, scores, withdrawal, ...props
}: ScoreSummaryProps) {
  const titleId = useId();
  const items = groups.flatMap((group) => group.items);
  const blockedReason = isPublished
    ? RESULTS_PUBLISHED
    : checkSendable(items, { isSubmitted: status !== "not_submitted", isPastDeadline });
  return (
    <section aria-labelledby={titleId} className="surface space-y-4 px-5 py-5 text-sm lg:sticky lg:top-6">
      <DossierStatusLine status={status} />
      {status === "needs_supplement" && (
        <p>
          Mục bị trả lại nằm ở màn{" "}
          <Link href="/lcd/phan-hoi" className="font-medium text-primary underline">
            Phản hồi
          </Link>
          . Còn hạn bổ sung thì sửa điểm và gửi lại ở đó.
        </p>
      )}
      <ScoreTotals titleId={titleId} groups={groups} scores={scores} canSend={!blockedReason} />
      {blockedReason ? <p className="border-t pt-4 text-muted-foreground">{blockedReason}</p> : <SendControls {...props} />}
      <ResultNotice lastAction={props.lastAction} />
      {withdrawal && !isPublished && (
        <WithdrawPanel
          withdrawal={withdrawal}
          submissionDeadline={props.submissionDeadline}
          isPending={props.isPending}
          isWithdrawing={props.isPending && props.lastAction?.action === "withdraw"}
          onWithdraw={props.onWithdraw}
        />
      )}
    </section>
  );
}

type SendControlsProps = Pick<
  ScoreSummaryProps,
  | "invalidCount"
  | "showsErrors"
  | "boardConfirmed"
  | "confirmationError"
  | "lastAction"
  | "isPending"
  | "onConfirmChange"
  | "onSave"
  | "onSubmit"
>;

function SendControls({ invalidCount, showsErrors, lastAction, isPending, ...props }: SendControlsProps) {
  const pendingAction = isPending ? lastAction?.action : undefined;
  return (
    <>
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
      <div className="space-y-3">
        <Button type="button" size="lg" className="w-full" disabled={isPending} onClick={props.onSubmit}>
          <Send className="size-4" aria-hidden />
          {pendingAction === "submit" ? "Đang gửi…" : "Gửi lên Đoàn trường"}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="w-full"
          disabled={isPending}
          onClick={props.onSave}
        >
          {pendingAction === "save" ? "Đang lưu…" : "Lưu nháp"}
        </Button>
      </div>
      <p className="text-muted-foreground">
        Lưu nháp để giữ điểm vừa nhập, còn ô trống vẫn lưu được. Mục đã gửi thì chỉ sửa được khi rút hồ
        sơ hoặc bị Đoàn trường trả lại.
      </p>
    </>
  );
}

interface ScoreTotalsProps extends Pick<ScoreSummaryProps, "groups" | "scores"> {
  titleId: string;
  canSend: boolean;
}

function ScoreTotals({ titleId, groups, scores, canSend }: ScoreTotalsProps) {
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
          <p>{canSend && "Vẫn gửi được. "}Các điều kiện đó tính 0 điểm.</p>
        </div>
      )}
      {incompleteBonus > 0 && (
        <div className="rounded-lg bg-warning-soft px-4 py-3">
          <p className="font-semibold text-warning">{incompleteBonus} mục thưởng kê khai chưa đủ minh chứng</p>
          <p>{canSend && "Vẫn gửi được. "}Các mục đó tính 0 điểm.</p>
        </div>
      )}
    </>
  );
}

function ResultNotice({ lastAction }: Pick<ScoreSummaryProps, "lastAction">) {
  const result = lastAction?.result;
  return (
    <div aria-live="polite">
      {result?.ok && <p className="rounded-lg bg-info-soft px-4 py-3 text-info">{describeSuccess(lastAction!)}</p>}
      {result && !result.ok && (
        <FieldError className="rounded-lg bg-danger-soft px-4 py-3 whitespace-pre-line">{result.error}</FieldError>
      )}
    </div>
  );
}

function describeSuccess({ action, result }: LastAction): string {
  if (action === "save") return "Đã lưu nháp. Phần này chưa được gửi lên Đoàn trường.";
  if (action === "withdraw") return "Đã rút hồ sơ. Sửa xong thì gửi lại trước hạn nộp.";
  const itemCount = result?.ok ? result.itemCount : 0;
  return `Đã gửi hồ sơ lên Đoàn trường, gồm ${itemCount} mục kê khai đủ.`;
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

export function ConfirmationField({ checked, error, onChange }: ConfirmationFieldProps) {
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
