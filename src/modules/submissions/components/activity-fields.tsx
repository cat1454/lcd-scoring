import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { type ActivityUsage, getSharedActivity, type SharedActivity } from "../activity-warnings";
import { type ActivityDraft, createBlankActivity, type FieldErrors } from "../declaration";
import type { Activity } from "../types";
import { ActivityPicker } from "./activity-picker";

interface ActivityFieldsProps {
  activities: ActivityDraft[];
  /** Hoạt động đã khai ở điều kiện khác, để chọn lại mà không phải nhập lần nữa. */
  usages: ActivityUsage[];
  isRequired: boolean;
  showsPostLink: boolean;
  /** Có link Drive chứa ảnh thì không cần link bài đăng. */
  acceptsPostOrPhoto: boolean;
  errors: FieldErrors;
  getWarnings: (activity: ActivityDraft) => string[];
  onChange: (activities: ActivityDraft[]) => void;
}

export function ActivityFields({ activities, usages, onChange, ...props }: ActivityFieldsProps) {
  const { isRequired, acceptsPostOrPhoto, ...rowProps } = props;
  const section = useRef<HTMLElement>(null);
  const headingId = useId();
  const [addedId, setAddedId] = useState<string>();

  const addBlank = () => {
    const blank = createBlankActivity(activities);
    setAddedId(blank.id);
    onChange([...activities, blank]);
  };
  const attach = ({ id, name, heldOn, postUrl = "" }: Activity) => {
    const filledRows = activities.filter((row) => row.name || row.heldOn || row.postUrl);
    flushSync(() => onChange([...filledRows, { id, name, heldOn, postUrl }]));
    // Nút vừa bấm bị khóa hoặc biến mất nên focus phải sang dòng vừa gắn.
    // Không dùng autoFocus: dòng này có thể thế chỗ dòng trống, React dùng lại dòng cũ nên autoFocus không chạy.
    section.current?.querySelector<HTMLElement>("ol > li:last-child input")?.focus();
  };
  const remove = (id: string) => {
    onChange(activities.filter((activity) => activity.id !== id));
    // Dòng vừa xóa đang giữ focus, chuyển sang nút gần nhất còn lại.
    section.current?.querySelector<HTMLElement>("[data-add-activity]")?.focus();
  };

  return (
    <section ref={section} aria-labelledby={headingId}>
      <h2 id={headingId} className="font-semibold">
        Hoạt động
      </h2>
      {!isRequired && (
        <p className="mt-1 text-sm text-muted-foreground">
          {acceptsPostOrPhoto
            ? "Cần link bài đăng trên fanpage hoặc hình ảnh, nộp một trong hai là đủ. Có link bài đăng thì khai ở đây, chỉ có ảnh thì dán link Drive ở dưới."
            : "Không bắt buộc. Khai khi minh chứng gắn với một hoạt động."}
        </p>
      )}
      <ol className="mt-3 space-y-4">
        {activities.map((activity, index) => (
          <ActivityRow
            // Không dùng mã: dòng đang gõ dở đổi sang mã thật khi lưu xong, dựng lại dòng thì mất con trỏ.
            key={index}
            {...rowProps}
            index={index}
            activity={activity}
            shared={getSharedActivity(activity.id, usages)}
            autoFocus={activity.id === addedId}
            onChange={(changed) => onChange(activities.map((other) => (other.id === changed.id ? changed : other)))}
            onRemove={() => remove(activity.id)}
          />
        ))}
      </ol>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <Button data-add-activity type="button" variant="outline" onClick={addBlank}>
          <Plus className="size-4" aria-hidden />
          Thêm hoạt động
        </Button>
        <ActivityPicker usages={usages} attachedIds={activities.map(({ id }) => id)} onPick={attach} />
      </div>
    </section>
  );
}

interface ActivityRowProps extends Pick<ActivityFieldsProps, "showsPostLink" | "errors" | "getWarnings"> {
  index: number;
  activity: ActivityDraft;
  shared: SharedActivity | undefined;
  autoFocus: boolean;
  onChange: (activity: ActivityDraft) => void;
  onRemove: () => void;
}

function ActivityRow({ index, activity, shared, errors, onChange, ...props }: ActivityRowProps) {
  const { showsPostLink, getWarnings, autoFocus, onRemove } = props;
  const rowId = useId();
  const sharedId = `${rowId}-dung-chung`;
  const warningId = `${rowId}-canh-bao`;
  const field = (name: "name" | "heldOn" | "postUrl") => {
    const id = `${rowId}-${name}`;
    const error = errors[`activities.${index}.${name}`];
    const isLocked = shared !== undefined && (name !== "postUrl" || shared.hasPost);
    return {
      error,
      errorId: `${id}-loi`,
      input: {
        id,
        value: activity[name],
        "aria-invalid": error ? true : undefined,
        "aria-describedby": [`${id}-loi`, isLocked && sharedId, warningId].filter(Boolean).join(" "),
        readOnly: isLocked,
        className: isLocked ? "bg-muted" : undefined,
        onChange: (event: React.ChangeEvent<HTMLInputElement>) => onChange({ ...activity, [name]: event.target.value }),
      },
    };
  };
  const [name, heldOn, postUrl] = [field("name"), field("heldOn"), field("postUrl")];

  return (
    <li className="rounded-xl border p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-semibold text-muted-foreground">Hoạt động {index + 1}</p>
        <Button type="button" variant="ghost" size="sm" onClick={onRemove}>
          Xóa<span className="sr-only"> hoạt động {index + 1}</span>
        </Button>
      </div>
      {shared && (
        <p id={sharedId} className="mb-3 text-sm text-muted-foreground">
          Dùng chung với {shared.itemLabels.join(", ")} nên không sửa ở đây. Muốn sửa, xóa dòng này rồi sửa ở{" "}
          {shared.itemLabels.join(", ")}.
        </p>
      )}
      <Field>
        <FieldLabel htmlFor={name.input.id}>Tên hoạt động</FieldLabel>
        <Input {...name.input} autoComplete="off" autoFocus={autoFocus} />
        <FieldError id={name.errorId}>{name.error}</FieldError>
      </Field>
      <div className="mt-4 grid items-start gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor={heldOn.input.id}>Ngày tổ chức</FieldLabel>
          <Input {...heldOn.input} type="date" />
          <FieldError id={heldOn.errorId}>{heldOn.error}</FieldError>
        </Field>
        {showsPostLink && (
          <Field>
            <FieldLabel htmlFor={postUrl.input.id}>Link bài đăng trên fanpage</FieldLabel>
            <Input {...postUrl.input} inputMode="url" placeholder="https://…" autoComplete="off" />
            <FieldError id={postUrl.errorId}>{postUrl.error}</FieldError>
          </Field>
        )}
      </div>
      <div id={warningId} aria-live="polite">
        {getWarnings(activity).map((warning) => (
          <p key={warning} className="mt-3 rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning">
            {warning}
          </p>
        ))}
      </div>
    </li>
  );
}
