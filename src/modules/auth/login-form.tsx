"use client";

import { Eye, EyeOff } from "lucide-react";
import { useActionState, useState } from "react";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { signInAction } from "./actions";

const ERROR_ID = "dang-nhap-loi";

export function LoginForm() {
  const [state, formAction, isPending] = useActionState(signInAction, { username: "" });
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const errorProps = state.error ? { "aria-invalid": true, "aria-describedby": ERROR_ID } : {};
  const ToggleIcon = isPasswordVisible ? EyeOff : Eye;

  return (
    <form action={formAction}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="username">Tên đăng nhập</FieldLabel>
          <Input
            id="username"
            name="username"
            key={state.username}
            defaultValue={state.username}
            placeholder="Tên đăng nhập Đoàn trường cấp"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            {...errorProps}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="password">Mật khẩu</FieldLabel>
          <div className="relative">
            <Input
              id="password"
              name="password"
              type={isPasswordVisible ? "text" : "password"}
              autoComplete="current-password"
              className="pr-11"
              required
              {...errorProps}
            />
            <button
              type="button"
              aria-label="Hiện mật khẩu"
              aria-pressed={isPasswordVisible}
              onClick={() => setIsPasswordVisible((isVisible) => !isVisible)}
              className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-lg text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ToggleIcon className="size-4" aria-hidden />
            </button>
          </div>
        </Field>
        <FieldError id={ERROR_ID}>{state.error}</FieldError>
        <Button type="submit" size="lg" disabled={isPending}>
          {isPending ? "Đang đăng nhập…" : "Đăng nhập"}
        </Button>
      </FieldGroup>
    </form>
  );
}
