"use client";

import { useRef, useState, useTransition } from "react";
import { flushSync } from "react-dom";

import { type CheckResult, checkSelfScoringAction } from "../actions";
import type { ScoreGroup } from "../score-groups";
import {
  BOARD_CONFIRMATION_ERROR,
  createScoreDraft,
  type SelfScoring,
  validateScores,
} from "../self-scoring";
import { ScoreGroupTable } from "./score-group-table";
import { ScoreSummary } from "./score-summary";

async function checkOnServer(draft: SelfScoring): Promise<CheckResult> {
  try {
    return await checkSelfScoringAction(draft);
  } catch (cause) {
    console.error(cause);
    return { ok: false, error: "Chưa nhận được trả lời từ máy chủ. Kiểm tra mạng hoặc đăng nhập lại rồi thử lại." };
  }
}

export function SelfScoringForm({ groups }: { groups: ScoreGroup[] }) {
  const items = groups.flatMap((group) => group.items);
  const [draft, setDraft] = useState<SelfScoring>(() => ({
    scores: createScoreDraft(items),
    boardConfirmed: false,
  }));
  const [openCodes, setOpenCodes] = useState<string[]>([]);
  const [showsErrors, setShowsErrors] = useState(false);
  const [checked, setChecked] = useState<{ draft: SelfScoring; result: CheckResult }>();
  const [isPending, startTransition] = useTransition();
  const container = useRef<HTMLDivElement>(null);

  const errors = validateScores(items, draft.scores);
  // Kết quả chỉ đúng với bản đã gửi đi; sửa tiếp trong lúc chờ thì bỏ.
  const result = checked?.draft === draft ? checked.result : undefined;

  const toggle = (code: string) =>
    setOpenCodes(openCodes.includes(code) ? openCodes.filter((other) => other !== code) : [...openCodes, code]);

  const showErrors = () => {
    const hasError = (group: ScoreGroup) => group.items.some(({ code }) => code in errors);
    flushSync(() => {
      setShowsErrors(true);
      setOpenCodes([...new Set([...openCodes, ...groups.filter(hasError).map(({ code }) => code)])]);
    });
    container.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  };

  const submit = () => {
    setChecked(undefined);
    if (Object.keys(errors).length > 0 || !draft.boardConfirmed) return showErrors();
    startTransition(async () => setChecked({ draft, result: await checkOnServer(draft) }));
  };

  // Không dùng <form>: bấm Enter ở ô điểm không được thành gửi hồ sơ.
  return (
    <div ref={container} className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <ScoreGroupTable
        groups={groups}
        scores={draft.scores}
        errors={errors}
        showsErrors={showsErrors}
        openCodes={openCodes}
        onToggle={toggle}
        onScoreChange={(code, score) => setDraft({ ...draft, scores: { ...draft.scores, [code]: score } })}
      />
      <ScoreSummary
        groups={groups}
        scores={draft.scores}
        invalidCount={Object.keys(errors).length}
        showsErrors={showsErrors}
        boardConfirmed={draft.boardConfirmed}
        confirmationError={showsErrors && !draft.boardConfirmed ? BOARD_CONFIRMATION_ERROR : undefined}
        result={result}
        isPending={isPending}
        onConfirmChange={(boardConfirmed) => setDraft({ ...draft, boardConfirmed })}
        onSubmit={submit}
      />
    </div>
  );
}
