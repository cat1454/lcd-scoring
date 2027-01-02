"use client";

import { RotateCcw } from "lucide-react";
import { type ReactNode, type RefObject, useId, useRef, useState, useTransition } from "react";
import { flushSync } from "react-dom";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

import { reopenRankingAction } from "../actions";
import { MAX_REOPEN_REASON_LENGTH, validateReopenReason } from "../publish-input";

interface RankingReopenShellProps {
  periodId: string;
  publishedAt: string;
  schoolYearLabel: string;
  description: string;
  summarySlot: ReactNode;
  councilDecisionSlot: ReactNode;
  tableSlot: ReactNode;
}

const NETWORK_ERROR = "Chưa nhận được trả lời từ máy chủ. Kiểm tra mạng hoặc đăng nhập lại rồi thử lại.";

export function RankingReopenShell({
  periodId,
  publishedAt,
  schoolYearLabel,
  description,
  summarySlot,
  councilDecisionSlot,
  tableSlot,
}: RankingReopenShellProps) {
  const [isReopening, setIsReopening] = useState(false);
  const [reason, setReason] = useState("");
  const [showsValidation, setShowsValidation] = useState(false);
  const [actionError, setActionError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  const triggerWrapperRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const reasonError = showsValidation ? validateReopenReason(reason) : undefined;

  const openReopen = () => {
    setActionError(undefined);
    setShowsValidation(false);
    flushSync(() => setIsReopening(true));
    textareaRef.current?.focus();
  };

  const cancelReopen = () => {
    flushSync(() => {
      setIsReopening(false);
      setReason("");
      setShowsValidation(false);
      setActionError(undefined);
    });
    triggerWrapperRef.current?.querySelector("button")?.focus();
  };

  const changeReason = (value: string) => {
    setReason(value);
    setActionError(undefined);
  };

  const confirmReopen = () => {
    setActionError(undefined);
    const error = validateReopenReason(reason);
    if (error) {
      flushSync(() => setShowsValidation(true));
      textareaRef.current?.focus();
      return;
    }
    startTransition(async () => {
      try {
        const result = await reopenRankingAction({ periodId, publishedAt, reason });
        if (!result.ok) setActionError(result.error);
      } catch (cause) {
        console.error(cause);
        setActionError(NETWORK_ERROR);
      }
    });
  };

  return (
    <>
      <PageHeader
        title="Xếp loại"
        description={description}
        actions={
          <div ref={triggerWrapperRef}>
            <Button type="button" variant="outline" disabled={isPending || isReopening} onClick={openReopen}>
              <RotateCcw className="size-4" aria-hidden />
              Mở lại để sửa điểm
            </Button>
          </div>
        }
      />
      {isReopening && (
        <ReopenRankingPanel
          schoolYearLabel={schoolYearLabel}
          textareaRef={textareaRef}
          reason={reason}
          reasonError={reasonError}
          actionError={actionError}
          isPending={isPending}
          onReasonChange={changeReason}
          onConfirm={confirmReopen}
          onCancel={cancelReopen}
        />
      )}
      {summarySlot}
      {councilDecisionSlot}
      {tableSlot}
    </>
  );
}

interface ReopenRankingPanelProps {
  schoolYearLabel: string;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  reason: string;
  reasonError?: string;
  actionError?: string;
  isPending: boolean;
  onReasonChange: (value: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
}

function ReopenRankingPanel({
  schoolYearLabel,
  textareaRef,
  reason,
  reasonError,
  actionError,
  isPending,
  onReasonChange,
  onConfirm,
  onCancel,
}: ReopenRankingPanelProps) {
  const reasonId = useId();
  const reasonErrorId = useId();

  return (
    <section className="surface mb-6 border-l-4 border-l-warning px-5 py-4 text-sm">
      <h2 className="text-base font-semibold">Mở lại kết quả xếp loại</h2>
      <p className="mt-1">
        Mở lại kết quả năm học {schoolYearLabel} sẽ gỡ bảng xếp loại đã công bố và mở khóa điểm chính thức để sửa.
        Trong lúc mở lại, Liên chi đoàn không thấy kết quả xếp loại; sửa điểm xong phải công bố lại.
      </p>
      <div className="mt-4">
        <Field>
          <FieldLabel htmlFor={reasonId}>Lý do mở lại</FieldLabel>
          <FieldDescription>Tối đa {MAX_REOPEN_REASON_LENGTH} ký tự.</FieldDescription>
          <Textarea
            id={reasonId}
            ref={textareaRef}
            value={reason}
            required
            disabled={isPending}
            aria-invalid={reasonError ? true : undefined}
            aria-describedby={reasonError ? reasonErrorId : undefined}
            onChange={(event) => onReasonChange(event.target.value)}
          />
          <FieldError id={reasonErrorId}>{reasonError}</FieldError>
        </Field>
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button type="button" disabled={isPending} onClick={onConfirm}>
          {isPending ? "Đang mở lại…" : "Xác nhận mở lại"}
        </Button>
        <Button type="button" variant="outline" disabled={isPending} onClick={onCancel}>
          Hủy
        </Button>
      </div>
      <FieldError className="mt-3">{actionError}</FieldError>
    </section>
  );
}
