"use client";

import { useLayoutEffect, useRef, useState, useTransition, type ReactNode, type SubmitEvent } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";

import { PageHeader } from "@/components/layout/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { cn } from "@/lib/utils";

import { saveDeclarationAction, type SaveDeclarationResult } from "../actions";
import { type ActivityUsage, getActivityWarnings } from "../activity-warnings";
import { getDeclarationState } from "../completeness";
import { adoptSavedIds, createBlankActivity, type DeclarationDraft, getDeclarationFields, toEntry, validateDeclaration } from "../declaration";
import { getDeclarationVersion } from "../declaration-version";
import { checkDriveLink } from "../evidence-link";
import { receiveReply } from "../server-reply";
import type { Condition, ConditionEntry, DossierPeriod, EvidenceCode } from "../types";
import { ActivityFields } from "./activity-fields";
import { DeclarationBadge } from "./declaration-badge";
import { type DriveFolder, DriveFolderCard } from "./drive-folder-card";
import { EvidenceLinkFields } from "./evidence-link-fields";
import { ModeField } from "./mode-field";

interface DeclarationFormProps {
  condition: Condition;
  /** Vị trí của điều kiện trong bộ tiêu chí. */
  breadcrumb: string;
  listHref: string;
  evidenceLabels: Record<EvidenceCode, string>;
  usages: ActivityUsage[];
  period: DossierPeriod;
  driveFolder: DriveFolder;
  /** Khung yêu cầu của điều kiện, dựng ở máy chủ. */
  children: ReactNode;
}

const PENDING_LINK_ERROR = "Link này chưa được thêm. Bấm Thêm, hoặc xóa trống ô này.";

export function DeclarationForm({ condition, usages, period, ...props }: DeclarationFormProps) {
  const loadedVersion = getDeclarationVersion(condition.entry);
  const [seenVersion, setSeenVersion] = useState(loadedVersion);
  const [draft, setDraft] = useState(() => createDraft(condition, condition.entry));
  /** Bản đang lưu mà phần đang nhập dựa vào. CSDL đã khác bản này thì máy chủ từ chối lưu. */
  const [opened, setOpened] = useState({ version: loadedVersion, draft });
  const [pendingUrl, setPendingUrl] = useState("");
  const [pendingError, setPendingError] = useState<string>();
  const [showsErrors, setShowsErrors] = useState(false);
  const [saved, setSaved] = useState<{ draft: DeclarationDraft; result: SaveDeclarationResult }>();
  const [isPending, startTransition] = useTransition();
  const form = useRef<HTMLFormElement>(null);

  const fields = getDeclarationFields(condition, draft.participationMode);
  const errors = showsErrors ? validateDeclaration(condition, draft) : {};
  // Kết quả chỉ đúng với bản đã lưu; sửa tiếp thì bỏ.
  const result = saved?.draft === draft ? saved.result : undefined;

  // Màn vừa tải lại với bản mới hơn: chưa sửa gì thì hiện luôn bản mới, đang sửa dở thì giữ và để máy chủ báo.
  if (loadedVersion !== seenVersion) {
    setSeenVersion(loadedVersion);
    if (loadedVersion !== opened.version && draft === opened.draft) {
      const loadedDraft = createDraft(condition, condition.entry);
      setDraft(loadedDraft);
      setOpened({ version: loadedVersion, draft: loadedDraft });
    }
  }

  // Next giữ màn này khi sang màn khác; rời màn thì bỏ thông báo cũ, nhưng giữ phần đang nhập.
  useLayoutEffect(() => () => setSaved(undefined), []);

  const update = (changes: Partial<DeclarationDraft>) => setDraft({ ...draft, ...changes });
  const changePendingUrl = (url: string) => {
    setPendingUrl(url);
    setPendingError(undefined);
  };
  const addLink = () => {
    const error = checkDriveLink(pendingUrl, draft.links.map(({ url }) => url));
    if (error) return setPendingError(error);
    // Chỉ có một loại để chọn thì đánh dấu sẵn.
    const evidenceNames = fields?.driveEvidence.length === 1 ? fields.driveEvidence : [];
    update({ links: [...draft.links, { url: pendingUrl.trim(), evidenceNames }] });
    changePendingUrl("");
  };

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaved(undefined);
    const hasPendingLink = Boolean(fields?.driveEvidence.length && pendingUrl.trim());
    if (hasPendingLink || Object.keys(validateDeclaration(condition, draft)).length > 0) {
      flushSync(() => {
        setShowsErrors(true);
        if (hasPendingLink) setPendingError(PENDING_LINK_ERROR);
      });
      form.current?.querySelector<HTMLElement>('input[aria-invalid="true"], input[data-invalid]')?.focus();
      return;
    }
    startTransition(async () => {
      const input = { ...draft, openedVersion: opened.version };
      const reply = await receiveReply(saveDeclarationAction(period.schoolYear, condition.code, input));
      if (!reply.ok) return setSaved({ draft, result: reply });
      // Hiện bản đã lưu, để hoạt động mới có mã thật; đã sửa tiếp trong lúc chờ thì giữ phần đang sửa, chỉ đổi mã.
      const { entry } = reply;
      const savedDraft = createDraft(condition, entry);
      setDraft((current) => {
        if (current === draft) return savedDraft;
        return { ...current, activities: adoptSavedIds(current.activities, draft.activities, entry.activities) };
      });
      setOpened({ version: getDeclarationVersion(entry), draft: savedDraft });
      setSaved({ draft: savedDraft, result: reply });
    });
  };

  return (
    <form ref={form} onSubmit={handleSubmit} noValidate>
      <PageHeader
        title="Kê khai hoạt động"
        description={props.breadcrumb}
        actions={
          <div className="flex gap-3">
            <Link href={props.listHref} className={cn(buttonVariants({ variant: "ghost" }))}>
              Về danh sách
            </Link>
            {!condition.closedReason && (
              <Button type="submit" disabled={isPending}>
                {isPending ? "Đang lưu…" : "Lưu minh chứng"}
              </Button>
            )}
          </div>
        }
      />
      {condition.closedReason && (
        <p className="mb-6 rounded-xl bg-info-soft px-5 py-3 text-sm text-info">
          {condition.closedReason} Nội dung bên dưới chỉ để xem.
        </p>
      )}
      <ResultNotice result={result} isReturned={condition.status === "needs_supplement"} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        {props.children}
        <fieldset
          disabled={Boolean(condition.closedReason)}
          // Nội dung chỉ để xem vẫn phải đọc rõ.
          className={cn("min-w-0 space-y-6 rounded-xl border px-6 py-5", condition.closedReason && "[&_input:disabled]:opacity-100")}
        >
          <legend className="sr-only">Nội dung kê khai</legend>
          {condition.modes && (
            <ModeField
              modes={Object.keys(condition.modes)}
              value={draft.participationMode}
              error={errors.participationMode}
              onChange={(participationMode) => update({ participationMode })}
            />
          )}
          {fields && (
            <ActivityFields
              activities={draft.activities}
              usages={usages}
              isRequired={fields.needsActivity}
              showsPostLink={fields.showsPostLink}
              acceptsPostOrPhoto={fields.acceptsPostOrPhoto}
              errors={errors}
              getWarnings={(activity) => getActivityWarnings(condition, activity, usages, period)}
              onChange={(activities) => update({ activities })}
            />
          )}
          {fields && fields.driveEvidence.length > 0 && (
            <>
              <DriveFolderCard {...props.driveFolder} />
              <EvidenceLinkFields
                links={draft.links}
                driveEvidence={fields.driveEvidence}
                acceptsPostOrPhoto={fields.acceptsPostOrPhoto}
                evidenceLabels={props.evidenceLabels}
                errors={errors}
                pendingUrl={pendingUrl}
                pendingError={pendingError}
                onPendingChange={changePendingUrl}
                onAdd={addLink}
                onChange={(links) => update({ links })}
              />
              <p className="text-sm text-muted-foreground">Tải tệp lên thư mục Drive trước, rồi dán link vào đây.</p>
            </>
          )}
          <CompletenessLine
            condition={{ ...condition, entry: toEntry(condition, draft) }}
            evidenceLabels={props.evidenceLabels}
          />
        </fieldset>
      </div>
    </form>
  );
}

/** Điều kiện bắt buộc có hoạt động thì mở sẵn một dòng trống, trừ khi chỉ để xem. */
function createDraft(condition: Condition, entry: ConditionEntry): DeclarationDraft {
  const { participationMode, links, activities } = entry;
  const rows = activities.map(({ postUrl = "", ...activity }) => ({ ...activity, postUrl }));
  const needsActivity = condition.modes || getDeclarationFields(condition, participationMode)?.needsActivity;
  return {
    participationMode,
    links,
    activities: rows.length === 0 && needsActivity && !condition.closedReason ? [createBlankActivity([])] : rows,
  };
}

function ResultNotice({ result, isReturned }: { result?: SaveDeclarationResult; isReturned: boolean }) {
  return (
    <div aria-live="polite">
      {result?.ok && (
        <p className="mb-6 rounded-xl bg-info-soft px-5 py-3 text-sm text-info">
          Đã lưu nháp. Phần này chưa được gửi lên Đoàn trường.
          {isReturned && (
            <>
              {" "}
              <Link href="/lcd/phan-hoi" className="font-semibold underline">
                Xem lại điểm và gửi lại ở màn Phản hồi
              </Link>
            </>
          )}
        </p>
      )}
      {result && !result.ok && (
        <FieldError className="mb-6 rounded-xl bg-danger-soft px-5 py-3">{result.error}</FieldError>
      )}
    </div>
  );
}

function CompletenessLine({ condition, evidenceLabels }: Pick<DeclarationFormProps, "condition" | "evidenceLabels">) {
  const state = getDeclarationState(condition);
  return (
    <div aria-live="polite" className="flex flex-wrap items-center gap-3 border-t pt-4 text-sm">
      <DeclarationBadge state={state} />
      {state.status === "partial" && (
        <p className="text-warning">{state.missingEvidence.map((code) => evidenceLabels[code]).join("; ")}</p>
      )}
    </div>
  );
}
