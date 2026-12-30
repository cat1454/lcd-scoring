import { useId, useRef } from "react";
import { FileText, Folder, Plus } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import type { FieldErrors } from "../declaration";
import type { EvidenceCode, EvidenceLink } from "../types";

interface EvidenceLinkFieldsProps {
  links: EvidenceLink[];
  /** Các loại minh chứng nộp bằng link Drive ở điều kiện này. */
  driveEvidence: EvidenceCode[];
  /** Có link bài đăng thì không cần link Drive chứa ảnh. */
  acceptsPostOrPhoto: boolean;
  evidenceLabels: Record<EvidenceCode, string>;
  errors: FieldErrors;
  /** Link đang dán, chưa bấm Thêm. */
  pendingUrl: string;
  pendingError?: string;
  onPendingChange: (url: string) => void;
  onAdd: () => void;
  onChange: (links: EvidenceLink[]) => void;
}

export function EvidenceLinkFields({ links, errors, onChange, ...props }: EvidenceLinkFieldsProps) {
  const { driveEvidence, acceptsPostOrPhoto, evidenceLabels, pendingUrl, pendingError, onPendingChange, onAdd } = props;
  const input = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const errorId = useId();
  const hintId = useId();

  const add = () => {
    onAdd();
    input.current?.focus();
  };
  const remove = (index: number) => {
    onChange(links.filter((_, other) => other !== index));
    input.current?.focus();
  };

  return (
    <section>
      <Field>
        <FieldLabel htmlFor={inputId}>Link minh chứng trên Drive</FieldLabel>
        {acceptsPostOrPhoto && (
          <p id={hintId} className="text-sm text-muted-foreground">
            Riêng hình ảnh: chỉ cần link Drive chứa ảnh khi hoạt động chưa có link bài đăng trên fanpage.
          </p>
        )}
        <div className="flex gap-3">
          <Input
            ref={input}
            id={inputId}
            inputMode="url"
            autoComplete="off"
            placeholder="Dán link tệp hoặc thư mục con trên Drive"
            value={pendingUrl}
            onChange={(event) => onPendingChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              // Enter ở ô này là thêm link, không phải lưu cả form.
              event.preventDefault();
              add();
            }}
            aria-invalid={pendingError ? true : undefined}
            aria-describedby={acceptsPostOrPhoto ? `${errorId} ${hintId}` : errorId}
          />
          <Button type="button" variant="outline" onClick={add}>
            <Plus className="size-4" aria-hidden />
            Thêm<span className="sr-only"> link</span>
          </Button>
        </div>
        <FieldError id={errorId}>{pendingError}</FieldError>
      </Field>
      <ul aria-label="Link đã thêm" className="mt-3 space-y-3">
        {links.map((link, index) => (
          <LinkCard
            key={link.url}
            link={link}
            number={index + 1}
            error={errors[`links.${index}`]}
            driveEvidence={driveEvidence}
            evidenceLabels={evidenceLabels}
            onChange={(changed) => onChange(links.map((other, position) => (position === index ? changed : other)))}
            onRemove={() => remove(index)}
          />
        ))}
      </ul>
    </section>
  );
}

interface LinkCardProps extends Pick<EvidenceLinkFieldsProps, "driveEvidence" | "evidenceLabels"> {
  link: EvidenceLink;
  number: number;
  error?: string;
  onChange: (link: EvidenceLink) => void;
  onRemove: () => void;
}

function LinkCard({ link, number, error, driveEvidence, evidenceLabels, onChange, onRemove }: LinkCardProps) {
  const isFolder = link.url.includes("/folders/");
  const Icon = isFolder ? Folder : FileText;
  const { evidenceNames } = link;
  const isMarked = evidenceNames.some((code) => driveEvidence.includes(code));
  const toggle = (code: EvidenceCode) =>
    onChange({
      ...link,
      evidenceNames: evidenceNames.includes(code)
        ? evidenceNames.filter((other) => other !== code)
        : [...evidenceNames, code],
    });

  return (
    <li className="rounded-xl border px-4 py-3 text-sm">
      <div className="flex items-center gap-3">
        <Icon className="size-5 shrink-0 text-primary" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{isFolder ? "Thư mục trên Drive" : "Tệp trên Drive"}</p>
          <p className="truncate text-muted-foreground" title={link.url}>
            {link.url}
          </p>
        </div>
        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "text-primary")}
        >
          Mở<span className="sr-only"> link {number} (mở tab mới)</span>
        </a>
        <Button type="button" variant="ghost" size="sm" onClick={onRemove}>
          Xóa<span className="sr-only"> link {number}</span>
        </Button>
      </div>
      <fieldset className="mt-2">
        <legend className="text-muted-foreground">Link này có loại minh chứng nào?</legend>
        <div className="mt-1.5 flex flex-wrap gap-x-5 gap-y-2">
          {driveEvidence.map((code) => (
            <label key={code} className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={evidenceNames.includes(code)}
                onChange={() => toggle(code)}
                className="size-4 accent-primary outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              />
              {evidenceLabels[code]}
            </label>
          ))}
        </div>
      </fieldset>
      {!isMarked && <p className="mt-2 text-warning">Chưa đánh dấu loại nào nên link này chưa được tính.</p>}
      <FieldError className="mt-2">{error}</FieldError>
    </li>
  );
}
