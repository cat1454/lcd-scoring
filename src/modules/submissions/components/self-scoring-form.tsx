"use client";

import { useLayoutEffect, useRef, useState, useTransition } from "react";
import { flushSync } from "react-dom";

import { type CheckResult, checkSelfScoringAction, saveScoresAction } from "../actions";
import type { ScoreGroup } from "../score-groups";
import {
  BOARD_CONFIRMATION_ERROR,
  createScoreDraft,
  pickChangedScores,
  type ScoreDraft,
  type ScoreErrors,
  type SelfScoring,
  validateFilledScores,
  validateScores,
} from "../self-scoring";
import { receiveReply } from "../server-reply";
import { ScoreGroupTable } from "./score-group-table";
import { type ScoreAction, ScoreSummary } from "./score-summary";

const dropSaved = (edits: ScoreDraft, saved: ScoreDraft): ScoreDraft =>
  Object.fromEntries(Object.entries(edits).filter(([code, text]) => text !== saved[code]));

export function SelfScoringForm({ groups }: { groups: ScoreGroup[] }) {
  const items = groups.flatMap((group) => group.items);
  /** `scores` chỉ giữ ô đã sửa trên màn này. */
  const [draft, setDraft] = useState<SelfScoring>({ scores: {}, boardConfirmed: false });
  const [openCodes, setOpenCodes] = useState<string[]>([]);
  const [showsErrors, setShowsErrors] = useState(false);
  const [lastAction, setLastAction] = useState<{ action: ScoreAction; draft: SelfScoring; result?: CheckResult }>();
  const [isPending, startTransition] = useTransition();
  const container = useRef<HTMLDivElement>(null);

  // Next giữ màn này khi sang màn khác, nên phần kê khai có thể đã đổi so với lúc nhập điểm.
  const scores = createScoreDraft(items, draft.scores);
  const errors = validateScores(items, scores);
  // Kết quả chỉ đúng với bản đã gửi đi; sửa tiếp trong lúc chờ thì bỏ.
  const result = lastAction?.draft === draft ? lastAction.result : undefined;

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

  const run = (action: ScoreAction, request: () => Promise<CheckResult>) => {
    setLastAction({ action, draft });
    startTransition(async () => {
      const result = await receiveReply(request());
      if (action !== "save" || !result.ok) return setLastAction({ action, draft, result });
      // Ô đã lưu thì từ nay hiện theo điểm trong CSDL; ô vừa sửa tiếp trong lúc chờ thì giữ.
      const savedDraft = { ...draft, scores: {} };
      // Đổi cùng lúc với dữ liệu mới từ máy chủ, để ô không chớp về điểm cũ.
      startTransition(() => {
        setDraft((current) => (current === draft ? savedDraft : { ...current, scores: dropSaved(current.scores, draft.scores) }));
        setLastAction({ action, draft: savedDraft, result });
      });
    });
  };
  /** Còn ô trống vẫn lưu được; điểm sai thì phải sửa trước. */
  const save = () => {
    setLastAction(undefined);
    const wrongScores = validateFilledScores(items, scores);
    if (Object.keys(wrongScores).length > 0) return openErrors(wrongScores);
    run("save", () => saveScoresAction(pickChangedScores(items, draft.scores)));
  };
  const submit = () => {
    setLastAction(undefined);
    if (Object.keys(errors).length > 0 || !draft.boardConfirmed) {
      setShowsErrors(true);
      return openErrors(errors);
    }
    run("submit", () => checkSelfScoringAction({ ...draft, scores }));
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
        groups={groups}
        scores={scores}
        invalidCount={Object.keys(errors).length}
        showsErrors={showsErrors}
        boardConfirmed={draft.boardConfirmed}
        confirmationError={showsErrors && !draft.boardConfirmed ? BOARD_CONFIRMATION_ERROR : undefined}
        action={lastAction?.action}
        result={result}
        isPending={isPending}
        onConfirmChange={(boardConfirmed) => setDraft({ ...draft, boardConfirmed })}
        onSave={save}
        onSubmit={submit}
      />
    </div>
  );
}
