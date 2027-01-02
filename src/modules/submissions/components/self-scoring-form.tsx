"use client";

import { useLayoutEffect, useRef, useState, useTransition } from "react";
import { flushSync } from "react-dom";

import {
  type SaveScoresResult,
  saveScoresAction,
  submitDossierAction,
  type SubmitResult,
  withdrawDossierAction,
  type WithdrawResult,
} from "../actions";
import type { DossierStatus } from "../dossier-status";
import type { ScoreGroup } from "../score-groups";
import {
  BOARD_CONFIRMATION_ERROR,
  createScoreDraft,
  keepOpenedScores,
  pickChangedScores,
  type ScoreDraft,
  type ScoreErrors,
  type SelfScoring,
  validateFilledScores,
  validateScores,
} from "../self-scoring";
import { receiveReply } from "../server-reply";
import type { DossierPeriod, WithdrawalState } from "../types";
import { ScoreGroupTable } from "./score-group-table";
import { type LastAction, ScoreSummary } from "./score-summary";

const dropSaved = (edits: ScoreDraft, saved: ScoreDraft): ScoreDraft =>
  Object.fromEntries(Object.entries(edits).filter(([code, text]) => text !== saved[code]));

interface SelfScoringFormProps {
  status: DossierStatus;
  period: DossierPeriod;
  /** Không có là hồ sơ chưa gửi hoặc đã rút. */
  withdrawal?: WithdrawalState;
  groups: ScoreGroup[];
}

export function SelfScoringForm({ status, period, withdrawal, groups }: SelfScoringFormProps) {
  const items = groups.flatMap((group) => group.items);
  /** `scores` chỉ giữ ô đã sửa trên màn này. */
  const [draft, setDraft] = useState<SelfScoring>({ scores: {}, boardConfirmed: false });
  /** Điểm đang lưu lúc bắt đầu sửa từng ô; xóa đi là nhớ lại từ điểm màn vừa tải. */
  const [openedScores, setOpenedScores] = useState<ScoreDraft>({});
  const [openCodes, setOpenCodes] = useState<string[]>([]);
  const [showsErrors, setShowsErrors] = useState(false);
  /** Có `draft` thì chỉ hiện khi bản đó chưa bị sửa tiếp. */
  const [lastAction, setLastAction] = useState<LastAction & { draft?: SelfScoring }>();
  const [isPending, startTransition] = useTransition();
  const container = useRef<HTMLDivElement>(null);

  // Next giữ màn này khi sang màn khác, nên phần kê khai có thể đã đổi so với lúc nhập điểm.
  const scores = createScoreDraft(items, draft.scores);
  const errors = validateScores(items, scores);
  const keptScores = keepOpenedScores(items, draft.scores, openedScores);
  if (keptScores !== openedScores) setOpenedScores(keptScores);

  // Rời màn thì bỏ thông báo cũ, nhưng giữ điểm đang nhập.
  useLayoutEffect(() => () => setLastAction(undefined), []);

  const toggle = (code: string) =>
    setOpenCodes(openCodes.includes(code) ? openCodes.filter((other) => other !== code) : [...openCodes, code]);

  const openErrors = (found: ScoreErrors) => {
    const hasError = (group: ScoreGroup) => group.items.some(({ code }) => code in found);
    flushSync(() => {
      setOpenCodes([...new Set([...openCodes, ...groups.filter(hasError).map(({ code }) => code)])]);
    });
    container.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  };

  /** Còn ô trống vẫn lưu được; điểm sai thì phải sửa trước. */
  const save = () => {
    setLastAction(undefined);
    const wrongScores = validateFilledScores(items, scores);
    if (Object.keys(wrongScores).length > 0) return openErrors(wrongScores);
    setLastAction({ action: "save", draft });
    startTransition(async () => {
      const result: SaveScoresResult = await receiveReply(saveScoresAction(pickChangedScores(items, draft.scores)));
      if (!result.ok) return setLastAction({ action: "save", draft, result });
      // Ô đã lưu thì từ nay hiện theo điểm trong CSDL; ô vừa sửa tiếp trong lúc chờ thì giữ.
      const savedDraft = { ...draft, scores: {} };
      // Đổi cùng lúc với dữ liệu mới từ máy chủ, để ô không chớp về điểm cũ.
      startTransition(() => {
        setDraft((current) => (current === draft ? savedDraft : { ...current, scores: dropSaved(current.scores, draft.scores) }));
        setOpenedScores({});
        setLastAction({ action: "save", draft: savedDraft, result });
      });
    });
  };
  const submit = () => {
    setLastAction(undefined);
    if (Object.keys(errors).length > 0 || !draft.boardConfirmed) {
      setShowsErrors(true);
      return openErrors(errors);
    }
    setLastAction({ action: "submit", draft });
    const submission = { ...draft, scores, openedScores: { ...createScoreDraft(items), ...keptScores } };
    startTransition(async () => {
      const result: SubmitResult = await receiveReply(submitDossierAction(submission));
      startTransition(() => {
        // Câu báo trùng đã nêu điểm đang lưu, nên lần gửi sau so với điểm màn vừa tải. Lỗi khác thì người gửi chưa biết.
        if (result.ok || result.hasUnseenScores) setOpenedScores({});
        if (!result.ok) return setLastAction({ action: "submit", draft, result });
        // Lần gửi nào cũng phải xác nhận lại.
        setDraft((current) => ({ scores: dropSaved(current.scores, draft.scores), boardConfirmed: false }));
        setShowsErrors(false);
        setLastAction({ action: "submit", result });
      });
    });
  };
  const withdraw = (reason: string) => {
    if (!withdrawal) return;
    setLastAction({ action: "withdraw" });
    startTransition(async () => {
      const result: WithdrawResult = await receiveReply(withdrawDossierAction({ round: withdrawal.round, reason }));
      startTransition(() => {
        // Lần gửi sau khi rút cũng phải xác nhận lại.
        if (result.ok) setDraft((current) => ({ ...current, boardConfirmed: false }));
        setLastAction({ action: "withdraw", result });
      });
    });
  };

  // Không dùng <form>: bấm Enter ở ô điểm không được thành gửi hồ sơ.
  return (
    <div ref={container} className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <ScoreGroupTable
        groups={groups}
        scores={scores}
        errors={errors}
        showsErrors={showsErrors}
        openCodes={openCodes}
        onToggle={toggle}
        onScoreChange={(code, score) => setDraft({ ...draft, scores: { ...draft.scores, [code]: score } })}
      />
      <ScoreSummary
        status={status}
        isPastDeadline={period.isPastDeadline}
        submissionDeadline={period.submissionDeadline}
        withdrawal={withdrawal}
        groups={groups}
        scores={scores}
        invalidCount={Object.keys(errors).length}
        showsErrors={showsErrors}
        boardConfirmed={draft.boardConfirmed}
        confirmationError={showsErrors && !draft.boardConfirmed ? BOARD_CONFIRMATION_ERROR : undefined}
        lastAction={!lastAction?.draft || lastAction.draft === draft ? lastAction : undefined}
        isPending={isPending}
        onConfirmChange={(boardConfirmed) => setDraft({ ...draft, boardConfirmed })}
        onSave={save}
        onSubmit={submit}
        onWithdraw={withdraw}
      />
    </div>
  );
}
