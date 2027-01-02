"use client";

import { useId, useLayoutEffect, useRef, useState, useTransition } from "react";
import { flushSync } from "react-dom";
import { Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";

import { resendDossierAction, type SubmitResult } from "../actions";
import { ScoreField } from "../components/condition-score-row";
import { ConfirmationField } from "../components/score-summary";
import { getItemHeading, getItemLabel } from "../item-label";
import {
  BOARD_CONFIRMATION_ERROR,
  findScoreErrors,
  keepOpenedScores,
  mergeScores,
  type ScoreDraft,
  type SelfScoring,
} from "../self-scoring";
import { receiveReply } from "../server-reply";
import type { Condition } from "../types";
import { checkResend, countOpenSupplements, type SupplementSummary } from "./supplement";

interface ResendPanelProps {
  summary: SupplementSummary;
  /** Các mục đã bổ sung, sẽ nằm trong lần gửi lại. */
  items: Condition[];
}

const NEW_DRAFT: SelfScoring = { scores: {}, boardConfirmed: false };

/** Xem lại điểm, xác nhận rồi gửi lại. Gửi xong thì chỉ còn thông báo. */
export function ResendPanel({ summary, items }: ResendPanelProps) {
  /** `scores` chỉ giữ ô đã sửa trên màn này. */
  const [draft, setDraft] = useState(NEW_DRAFT);
  /** Điểm đang lưu lúc bắt đầu sửa từng ô; xóa đi là nhớ lại từ điểm màn vừa tải. */
  const [openedScores, setOpenedScores] = useState<ScoreDraft>({});
  const [showsErrors, setShowsErrors] = useState(false);
  const [result, setResult] = useState<SubmitResult>();
  const [isPending, startTransition] = useTransition();
  const container = useRef<HTMLDivElement>(null);
  const titleId = useId();

  const scores = mergeScores(items, draft.scores);
  const errors = findScoreErrors(items, scores);
  const blockedReason = checkResend(summary);
  const keptScores = keepOpenedScores(items, draft.scores, openedScores);
  if (keptScores !== openedScores) setOpenedScores(keptScores);

  // Next giữ màn này khi sang màn khác; rời màn thì bỏ thông báo cũ, nhưng giữ điểm đang nhập.
  useLayoutEffect(() => () => setResult(undefined), []);

  const change = (changes: Partial<SelfScoring>) => {
    setDraft({ ...draft, ...changes });
    setResult(undefined);
  };
  const resend = () => {
    setResult(undefined);
    if (Object.keys(errors).length > 0 || !draft.boardConfirmed) {
      flushSync(() => setShowsErrors(true));
      return container.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    }
    startTransition(async () => {
      const input = { scores, openedScores: { ...mergeScores(items), ...keptScores }, boardConfirmed: draft.boardConfirmed };
      const reply: SubmitResult = await receiveReply(resendDossierAction(input));
      startTransition(() => {
        setResult(reply);
        // Câu báo trùng đã nêu điểm đang lưu, nên lần gửi sau so với điểm màn vừa tải. Lỗi khác thì người gửi chưa biết.
        if (reply.ok || reply.hasUnseenScores) setOpenedScores({});
        if (!reply.ok) return;
        // Lần gửi nào cũng phải xác nhận lại.
        setDraft(NEW_DRAFT);
        setShowsErrors(false);
      });
    });
  };

  return (
    <div ref={container}>
      {countOpenSupplements(summary) > 0 && (
        <section aria-labelledby={titleId} className="mb-6 space-y-4 rounded-xl border px-6 py-5 text-sm">
          <h2 id={titleId} className="text-base font-bold">Gửi lại hồ sơ</h2>
          {blockedReason && <p className="text-muted-foreground">{blockedReason}</p>}
          {!blockedReason && (
            // Khóa khi đang gửi, để điểm trên màn luôn là điểm đã gửi.
            <fieldset disabled={isPending} className="space-y-4">
              <legend className="sr-only">Điểm tự chấm và xác nhận</legend>
              <ul className="divide-y border-y">
                {items.map((item) => (
                  <li key={item.code} className="flex items-start justify-between gap-6 py-3">
                    <div className="min-w-0">
                      <p className="text-[0.8125rem] font-semibold text-muted-foreground">{getItemHeading(item)}</p>
                      <p className="mt-0.5">{item.title}</p>
                    </div>
                    <ScoreField
                      label={getItemLabel(item)}
                      maxPoints={item.maxPoints}
                      score={scores[item.code]}
                      error={showsErrors || scores[item.code].trim() ? errors[item.code] : undefined}
                      onScoreChange={(score) => change({ scores: { ...draft.scores, [item.code]: score } })}
                    />
                  </li>
                ))}
              </ul>
              {summary.pending > 0 && (
                <p className="rounded-lg bg-warning-soft px-4 py-3">
                  <span className="font-semibold text-warning">Còn {summary.pending} mục chưa bổ sung.</span> Vẫn gửi lại
                  được phần đã bổ sung; các mục còn lại gửi tiếp được tới hạn bổ sung.
                </p>
              )}
              <ConfirmationField
                checked={draft.boardConfirmed}
                error={showsErrors && !draft.boardConfirmed ? BOARD_CONFIRMATION_ERROR : undefined}
                onChange={(boardConfirmed) => change({ boardConfirmed })}
              />
              <Button type="button" size="lg" onClick={resend}>
                <Send className="size-4" aria-hidden />
                {isPending ? "Đang gửi…" : "Gửi lại hồ sơ"}
              </Button>
            </fieldset>
          )}
          <p className="text-muted-foreground">
            Quá hạn mà chưa gửi lại thì phần đã sửa không được tính, Đoàn trường chấm theo lần gửi gần nhất.
          </p>
        </section>
      )}
      <div aria-live="polite">
        {result?.ok && (
          <p className="mb-6 rounded-xl bg-info-soft px-5 py-3 text-sm text-info">
            Đã gửi lại hồ sơ lên Đoàn trường, gồm {result.itemCount} mục đã bổ sung.
          </p>
        )}
        {result && !result.ok && (
          <FieldError className="mb-6 rounded-xl bg-danger-soft px-5 py-3 whitespace-pre-line">{result.error}</FieldError>
        )}
      </div>
    </div>
  );
}
