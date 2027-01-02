"use client";

import { Check } from "lucide-react";
import { type ReactNode, type RefObject, useId, useRef, useState, useTransition } from "react";
import { flushSync } from "react-dom";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

import { publishRankingAction } from "../actions";
import { formatScore } from "../format";
import { type CouncilDraftErrors, validateCouncilDraft } from "../publish-input";
import type { CouncilCaseView } from "../view-types";

interface RankingPublishShellProps {
  schoolYearLabel: string;
  description: string;
  openedVersion: string;
  councilCase: CouncilCaseView | null;
  summarySlot: ReactNode;
  tableSlot: ReactNode;
}

const NETWORK_ERROR = "Chưa nhận được trả lời từ máy chủ. Kiểm tra mạng hoặc đăng nhập lại rồi thử lại.";

export function RankingPublishShell({
  schoolYearLabel,
  description,
  openedVersion,
  councilCase,
  summarySlot,
  tableSlot,
}: RankingPublishShellProps) {
  const [selectedUnitIds, setSelectedUnitIds] = useState<string[]>([]);
  const [reason, setReason] = useState("");
  const [showsValidation, setShowsValidation] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [actionError, setActionError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  const publishWrapperRef = useRef<HTMLDivElement>(null);
  const confirmWrapperRef = useRef<HTMLDivElement>(null);
  const councilSectionRef = useRef<HTMLElement>(null);

  const councilErrors: CouncilDraftErrors = councilCase && showsValidation
    ? validateCouncilDraft(councilCase.seats, selectedUnitIds, reason)
    : {};

  const resetConfirmation = () => {
    setIsConfirming(false);
    setActionError(undefined);
  };

  const toggleCandidate = (unitId: string) => {
    setSelectedUnitIds((current) =>
      current.includes(unitId) ? current.filter((id) => id !== unitId) : [...current, unitId],
    );
    resetConfirmation();
  };

  const changeReason = (value: string) => {
    setReason(value);
    resetConfirmation();
  };

  const openConfirm = () => {
    setActionError(undefined);
    if (councilCase) {
      const errors = validateCouncilDraft(councilCase.seats, selectedUnitIds, reason);
      if (errors.selection || errors.reason) {
        flushSync(() => setShowsValidation(true));
        councilSectionRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
        return;
      }
    }
    flushSync(() => setIsConfirming(true));
    confirmWrapperRef.current?.querySelector("button")?.focus();
  };

  const cancelConfirm = () => {
    flushSync(resetConfirmation);
    publishWrapperRef.current?.querySelector("button")?.focus();
  };

  const confirmPublish = () => {
    setActionError(undefined);
    const payload = {
      openedVersion,
      council: councilCase ? { unitIds: selectedUnitIds, reason } : null,
    };
    startTransition(async () => {
      try {
        const result = await publishRankingAction(payload);
        if (!result.ok) setActionError(result.error);
      } catch (cause) {
        console.error(cause);
        setActionError(NETWORK_ERROR);
      }
    });
  };

  const selectedNames = councilCase
    ? councilCase.candidates.filter(({ unitId }) => selectedUnitIds.includes(unitId)).map(({ unitName }) => unitName)
    : [];

  return (
    <>
      <PageHeader
        title="Xếp loại"
        description={description}
        actions={
          <div ref={publishWrapperRef}>
            <Button type="button" disabled={isPending || isConfirming} onClick={openConfirm}>
              <Check className="size-4" aria-hidden />
              Chốt và công bố
            </Button>
          </div>
        }
      />
      {isConfirming && (
        <div ref={confirmWrapperRef}>
          <ConfirmPublishPanel
            schoolYearLabel={schoolYearLabel}
            selectedNames={selectedNames}
            reason={councilCase ? reason.trim() : undefined}
            isPending={isPending}
            error={actionError}
            onConfirm={confirmPublish}
            onCancel={cancelConfirm}
          />
        </div>
      )}
      {summarySlot}
      {councilCase && (
        <CouncilDecisionSection
          sectionRef={councilSectionRef}
          councilCase={councilCase}
          selectedUnitIds={selectedUnitIds}
          reason={reason}
          errors={councilErrors}
          isPending={isPending}
          onToggleCandidate={toggleCandidate}
          onReasonChange={changeReason}
        />
      )}
      {tableSlot}
    </>
  );
}

interface ConfirmPublishPanelProps {
  schoolYearLabel: string;
  selectedNames: readonly string[];
  reason?: string;
  isPending: boolean;
  error?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

function ConfirmPublishPanel({
  schoolYearLabel,
  selectedNames,
  reason,
  isPending,
  error,
  onConfirm,
  onCancel,
}: ConfirmPublishPanelProps) {
  return (
    <section className="surface mb-6 border-l-4 border-l-primary px-5 py-4 text-sm">
      <h2 className="text-base font-semibold">Xác nhận chốt và công bố</h2>
      <p className="mt-1">
        Sau khi chốt và công bố kết quả năm học {schoolYearLabel}, mọi điểm chính thức sẽ bị khóa và mọi Liên chi đoàn
        sẽ thấy kết quả xếp loại cùng bảng xếp hạng đầy đủ.
      </p>
      {selectedNames.length > 0 && (
        <p className="mt-2 text-muted-foreground">
          Hội đồng thi đua chọn: <span className="font-medium text-foreground">{selectedNames.join(", ")}</span>
        </p>
      )}
      {reason && (
        <p className="mt-1 text-muted-foreground">
          Lý do: <span className="whitespace-pre-line text-foreground">{reason}</span>
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        <Button type="button" disabled={isPending} onClick={onConfirm}>
          {isPending ? "Đang công bố…" : "Xác nhận chốt và công bố"}
        </Button>
        <Button type="button" variant="outline" disabled={isPending} onClick={onCancel}>
          Hủy
        </Button>
      </div>
      <FieldError className="mt-3">{error}</FieldError>
    </section>
  );
}

interface CouncilDecisionSectionProps {
  sectionRef: RefObject<HTMLElement | null>;
  councilCase: CouncilCaseView;
  selectedUnitIds: readonly string[];
  reason: string;
  errors: CouncilDraftErrors;
  isPending: boolean;
  onToggleCandidate: (unitId: string) => void;
  onReasonChange: (value: string) => void;
}

function CouncilDecisionSection({
  sectionRef,
  councilCase,
  selectedUnitIds,
  reason,
  errors,
  isPending,
  onToggleCandidate,
  onReasonChange,
}: CouncilDecisionSectionProps) {
  const titleId = useId();
  const selectionErrorId = useId();
  const reasonId = useId();
  const reasonErrorId = useId();

  return (
    <section ref={sectionRef} aria-labelledby={titleId} className="surface mb-6 px-5 py-5 text-sm">
      <fieldset disabled={isPending} className="space-y-4">
        <legend className="sr-only">Quyết định của Hội đồng thi đua</legend>
        <div>
          <h2 id={titleId} className="text-base font-semibold">Hội đồng thi đua quyết định suất cuối</h2>
          <p className="mt-1 text-muted-foreground">
            Có {councilCase.candidates.length} Liên chi đoàn đồng điểm ở suất cuối danh hiệu {councilCase.titleName}.
            Chọn đúng {councilCase.seats} Liên chi đoàn được nhận danh hiệu này và nhập lý do.
          </p>
        </div>
        <div className="space-y-2">
          <p className="font-medium">
            Đã chọn {selectedUnitIds.length} / {councilCase.seats} Liên chi đoàn
          </p>
          <ul className="space-y-2">
            {councilCase.candidates.map((candidate) => {
              const checked = selectedUnitIds.includes(candidate.unitId);
              return (
                <li key={candidate.unitId}>
                  <label className="flex cursor-pointer items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      aria-invalid={errors.selection ? true : undefined}
                      aria-describedby={errors.selection ? selectionErrorId : undefined}
                      onChange={() => onToggleCandidate(candidate.unitId)}
                      className="mt-0.5 size-4 shrink-0 accent-primary outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    />
                    <span>
                      <span className="font-medium">{candidate.unitName}</span>{" "}
                      <span className="text-muted-foreground">
                        (Tổng {formatScore(candidate.totalScore)} điểm · Bộ tiêu chí{" "}
                        {formatScore(candidate.criteriaScore)} điểm)
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
          <FieldError id={selectionErrorId}>{errors.selection}</FieldError>
        </div>
        <Field>
          <FieldLabel htmlFor={reasonId}>Lý do của Hội đồng thi đua</FieldLabel>
          <Textarea
            id={reasonId}
            value={reason}
            required
            aria-invalid={errors.reason ? true : undefined}
            aria-describedby={errors.reason ? reasonErrorId : undefined}
            onChange={(event) => onReasonChange(event.target.value)}
          />
          <FieldError id={reasonErrorId}>{errors.reason}</FieldError>
        </Field>
      </fieldset>
    </section>
  );
}
