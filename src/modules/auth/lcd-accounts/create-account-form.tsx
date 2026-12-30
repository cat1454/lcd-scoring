"use client";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

import { createLcdAccountAction } from "./actions";
import type { Credentials, UnitOption } from "./lcd-accounts";
import { useSubmit } from "./use-submit";

export const UNIT_FIELD_ID = "cap-tai-khoan-lcd";
const ERROR_ID = "cap-tai-khoan-loi";

interface CreateAccountFormProps {
  /** Các LCĐ chưa có tài khoản. */
  units: UnitOption[];
  onCreated: (credentials: Credentials) => void;
}

export function CreateAccountForm({ units, onCreated }: CreateAccountFormProps) {
  const { error, isPending, handleSubmit } = useSubmit(createLcdAccountAction, onCreated);

  return (
    <section className="mt-6 rounded-xl border bg-muted px-6 py-5">
      <h2 className="font-semibold">Cấp tài khoản mới</h2>
      {units.length === 0 ? (
        <p className="mt-1 text-sm text-muted-foreground">Mọi Liên chi đoàn đã có tài khoản.</p>
      ) : (
        <>
          <p className="mt-1 mb-5 text-sm text-muted-foreground">
            Mỗi Liên chi đoàn chỉ có một tài khoản. Liên chi đoàn đã có tài khoản sẽ không hiện trong danh sách chọn.
          </p>
          <form onSubmit={handleSubmit} aria-describedby={ERROR_ID}>
            <fieldset disabled={isPending} className="grid items-end gap-4 lg:grid-cols-[1fr_1fr_1fr_auto]">
              <Field>
                <FieldLabel htmlFor={UNIT_FIELD_ID}>Liên chi đoàn</FieldLabel>
                <NativeSelect id={UNIT_FIELD_ID} name="unitId" defaultValue="" required>
                  <NativeSelectOption value="" disabled>Chọn Liên chi đoàn…</NativeSelectOption>
                  {units.map(({ id, name }) => (
                    <NativeSelectOption key={id} value={id}>{name}</NativeSelectOption>
                  ))}
                </NativeSelect>
              </Field>
              <Field>
                <FieldLabel htmlFor="ten-dang-nhap-lcd">Tên đăng nhập</FieldLabel>
                <Input
                  id="ten-dang-nhap-lcd" name="username" placeholder="lcd.khoa-…"
                  autoComplete="off" autoCapitalize="none" spellCheck={false} required
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="thu-muc-drive-lcd">Link thư mục Drive</FieldLabel>
                <Input
                  id="thu-muc-drive-lcd" name="driveFolderUrl" type="url" placeholder="Thư mục đã chia sẻ cho Liên chi đoàn"
                  autoComplete="off" required
                />
              </Field>
              <Button type="submit">{isPending ? "Đang tạo…" : "Tạo tài khoản"}</Button>
            </fieldset>
          </form>
          <FieldError id={ERROR_ID} className="mt-3">{error}</FieldError>
          <p className="mt-3 text-sm text-muted-foreground">
            Đoàn trường tạo thư mục trên Drive của Đoàn trường, chia sẻ quyền tải lên cho Liên chi đoàn, rồi dán link vào đây.
          </p>
        </>
      )}
    </section>
  );
}
