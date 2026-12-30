"use client";

import { useId, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { resetLcdPasswordAction, updateDriveFolderAction } from "./actions";
import type { Credentials, LcdAccount } from "./lcd-accounts";
import { useSubmit } from "./use-submit";

interface RowFormProps<T> {
  account: LcdAccount;
  onCancel: () => void;
  onDone: (value: T) => void;
}

export function ResetPasswordForm({ account, onCancel, onDone }: RowFormProps<Credentials>) {
  const { error, isPending, handleSubmit } = useSubmit(resetLcdPasswordAction, onDone);
  const errorId = useId();
  return (
    <form onSubmit={handleSubmit} aria-describedby={errorId}>
      <p className="mb-3">
        Mật khẩu hiện tại của <strong>{account.unitName}</strong> sẽ hết hiệu lực và máy đang đăng nhập bị thoát ra.
      </p>
      <input type="hidden" name="accountId" value={account.id} />
      <FormRow submitLabel="Đặt lại mật khẩu" isPending={isPending} onCancel={onCancel}>
        <ReasonField placeholder="Ví dụ: Ban chấp hành Liên chi đoàn đổi nhiệm kỳ" autoFocus />
      </FormRow>
      <FieldError id={errorId} className="mt-3">{error}</FieldError>
    </form>
  );
}

export function DriveFolderForm({ account, onCancel, onDone }: RowFormProps<void>) {
  const { error, isPending, handleSubmit } = useSubmit(updateDriveFolderAction, onDone);
  const folderId = useId();
  const errorId = useId();
  return (
    <form onSubmit={handleSubmit} aria-describedby={errorId}>
      <input type="hidden" name="unitId" value={account.unitId} />
      <FormRow submitLabel="Lưu link" isPending={isPending} onCancel={onCancel}>
        <Field>
          <FieldLabel htmlFor={folderId}>Link thư mục Drive của {account.unitName}</FieldLabel>
          <Input
            id={folderId} name="driveFolderUrl" type="url" defaultValue={account.driveFolderUrl ?? ""}
            autoComplete="off" autoFocus required
          />
        </Field>
        <ReasonField placeholder="Lý do đổi link" />
      </FormRow>
      <FieldError id={errorId} className="mt-3">{error}</FieldError>
    </form>
  );
}

function ReasonField({ placeholder, autoFocus }: { placeholder: string; autoFocus?: boolean }) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>Lý do</FieldLabel>
      <Input id={id} name="reason" placeholder={placeholder} autoComplete="off" autoFocus={autoFocus} required />
    </Field>
  );
}

interface FormRowProps {
  submitLabel: string;
  isPending: boolean;
  onCancel: () => void;
  children: ReactNode;
}

/** Khóa mọi ô khi đang gửi, để chữ gõ thêm không bị mất lúc lưu xong. */
function FormRow({ submitLabel, isPending, onCancel, children }: FormRowProps) {
  return (
    <fieldset disabled={isPending} className="flex items-end gap-3">
      {children}
      <Button type="submit">{isPending ? "Đang lưu…" : submitLabel}</Button>
      <Button type="button" variant="ghost" onClick={onCancel}>Hủy</Button>
    </fieldset>
  );
}
