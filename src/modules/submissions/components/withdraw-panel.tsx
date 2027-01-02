import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Undo2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

import { formatDeadline } from "../feedback/format";
import type { WithdrawalState } from "../types";
import { REASON_REQUIRED } from "../withdrawal";

interface WithdrawPanelProps {
  withdrawal: WithdrawalState;
  /** Hạn nộp chung của kỳ. */
  submissionDeadline: Date;
  /** Đang chờ máy chủ, kể cả việc khác ở màn này. */
  isPending: boolean;
  isWithdrawing: boolean;
  onWithdraw: (reason: string) => void;
}

/** Nút rút cả hồ sơ; bấm thì mở ô lý do. Không rút được thì chỉ hiện lý do. */
export function WithdrawPanel({ withdrawal, submissionDeadline, isPending, isWithdrawing, onWithdraw }: WithdrawPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [showsError, setShowsError] = useState(false);
  const closedPanel = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const inputId = useId();
  const errorId = useId();

  if (withdrawal.blockedReason) {
    return <p className="border-t pt-4 text-muted-foreground">{withdrawal.blockedReason}</p>;
  }

  const toggle = (opens: boolean) => {
    flushSync(() => {
      setIsOpen(opens);
      setShowsError(false);
    });
    if (opens) input.current?.focus();
    else closedPanel.current?.querySelector("button")?.focus();
  };
  const confirm = () => {
    if (reason.trim()) return onWithdraw(reason);
    setShowsError(true);
    input.current?.focus();
  };

  if (!isOpen) {
    return (
      <div ref={closedPanel} className="border-t pt-4">
        <Button type="button" variant="outline" className="w-full" disabled={isPending} onClick={() => toggle(true)}>
          <Undo2 className="size-4" aria-hidden />
          Rút hồ sơ
        </Button>
      </div>
    );
  }
  const error = showsError && !reason.trim() ? REASON_REQUIRED : undefined;
  return (
    <div className="space-y-3 border-t pt-4">
      <p>
        Rút hồ sơ thì mọi mục đã nộp trở về &quot;Chưa nộp&quot; để sửa; phần kê khai và điểm vẫn còn.{" "}
        <span className="font-semibold">Nhớ gửi lại trước {formatDeadline(submissionDeadline)}</span>, nếu không thì hồ
        sơ coi như chưa gửi.
      </p>
      <Field>
        <FieldLabel htmlFor={inputId}>Lý do rút hồ sơ</FieldLabel>
        <Textarea
          ref={input}
          id={inputId}
          value={reason}
          disabled={isWithdrawing}
          aria-invalid={error ? true : undefined}
          aria-describedby={error && errorId}
          onChange={(event) => setReason(event.target.value)}
        />
        <FieldError id={errorId}>{error}</FieldError>
      </Field>
      <div className="flex gap-3">
        <Button type="button" className="flex-1" disabled={isPending} onClick={confirm}>
          {isWithdrawing ? "Đang rút…" : "Xác nhận rút"}
        </Button>
        <Button type="button" variant="outline" disabled={isPending} onClick={() => toggle(false)}>
          Hủy
        </Button>
      </div>
    </div>
  );
}
