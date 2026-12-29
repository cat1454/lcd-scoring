import Link from "next/link";
import { Suspense } from "react";

import { STEPS } from "@/components/layout/step-bar";
import { Button, buttonVariants } from "@/components/ui/button";
import type { Role } from "@/config/navigation";

import { homePath, type CurrentUser } from "./access";
import { signOutAction } from "./actions";
import { LoginForm } from "./login-form";
import { getCurrentUser } from "./session";

const STEP_OWNERS: Record<Role, string> = { "doan-truong": "Đoàn trường", lcd: "LCĐ" };

export function LoginScreen() {
  return (
    <main className="grid flex-1 lg:grid-cols-[3fr_4fr]">
      <Introduction />
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <Suspense fallback={null}>
            <LoginPanel />
          </Suspense>
        </div>
      </div>
    </main>
  );
}

function Introduction() {
  return (
    <div className="flex flex-col justify-between gap-12 border-r bg-muted px-6 py-12 lg:px-16">
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="flex size-10 items-center justify-center rounded-lg bg-primary font-bold text-primary-foreground"
        >
          Đ
        </span>
        <div className="leading-tight">
          <p className="font-semibold">Đoàn trường ĐH Bách khoa</p>
          <p className="text-sm text-muted-foreground">Đại học Đà Nẵng</p>
        </div>
      </div>
      <div className="max-w-md">
        <p className="text-4xl leading-tight font-bold">
          Chấm điểm thi đua <span className="block text-primary">Liên chi đoàn</span>
        </p>
        <p className="mt-4 text-muted-foreground">
          Liên chi đoàn gửi hồ sơ, Đoàn trường thẩm định và công bố xếp loại, tất cả ở một nơi.
        </p>
      </div>
      <ol aria-label="Các bước chấm điểm" className="flex max-w-sm flex-col gap-2">
        {STEPS.map(({ label, role }, index) => (
          <li
            key={label}
            data-role={role}
            className="flex items-center gap-3 rounded-lg border bg-background px-3 py-2 text-sm"
          >
            <span className="flex size-6 items-center justify-center rounded-full bg-primary-soft text-xs font-semibold text-primary">
              {index + 1}
            </span>
            <span className="flex-1">{label}</span>
            <span className="text-xs font-semibold text-primary">{STEP_OWNERS[role]}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

async function LoginPanel() {
  const user = await getCurrentUser();
  if (user) return <SignedInPanel user={user} />;
  return (
    <>
      <h1 className="text-2xl font-bold">Đăng nhập</h1>
      <p className="mt-1 mb-8 text-sm text-muted-foreground">Dùng tài khoản Đoàn trường hoặc tài khoản LCĐ.</p>
      <LoginForm />
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Tài khoản do Đoàn trường cấp, mỗi LCĐ một tài khoản. Quên mật khẩu? Liên hệ Đoàn trường để đặt lại.
      </p>
    </>
  );
}

function SignedInPanel({ user }: { user: CurrentUser }) {
  return (
    <>
      <h1 className="text-2xl font-bold">Bạn đang đăng nhập</h1>
      <p className="mt-1 mb-8 text-sm text-muted-foreground">Tài khoản: {user.displayName}</p>
      <div className="flex flex-col gap-3">
        <Link href={homePath(user.role)} className={buttonVariants({ size: "lg" })}>
          Vào trang chính
        </Link>
        <form action={signOutAction}>
          <Button type="submit" variant="outline" size="lg" className="w-full">
            Đăng xuất
          </Button>
        </form>
      </div>
    </>
  );
}
