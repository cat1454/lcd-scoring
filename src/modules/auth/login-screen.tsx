import Link from "next/link";
import { Suspense } from "react";

import { Button, buttonVariants } from "@/components/ui/button";

import { homePath, type CurrentUser } from "./access";
import { signOutAction } from "./actions";
import { FacultyOrbit } from "./faculty-orbit";
import { LoginForm } from "./login-form";
import styles from "./login-screen.module.css";
import { getCurrentUser } from "./session";

export function LoginScreen() {
  return (
    <main className={`relative grid flex-1 overflow-hidden lg:grid-cols-[minmax(0,34rem)_1fr] ${styles.backdrop}`}>
      <div className="flex flex-col justify-center gap-9 px-6 py-12 lg:pl-22">
        <Title />
        <div className="w-full max-w-md rounded-2xl border bg-background/90 p-8 shadow-[0_24px_60px_rgb(15_42_79/0.14)] backdrop-blur">
          {/* Hiện sẵn form đăng nhập trong lúc chờ đọc phiên, để thẻ không đổi chiều cao làm cả cột nhảy lên. */}
          <Suspense fallback={<SignInPanel />}>
            <LoginPanel />
          </Suspense>
        </div>
      </div>
      <div className={`hidden items-center justify-center lg:flex ${styles.fit}`}>
        <FacultyOrbit />
      </div>
    </main>
  );
}

function Title() {
  return (
    <div>
      <p className="text-sm font-bold tracking-[0.2em] text-primary uppercase">Đoàn trường Đại học Bách khoa · ĐHĐN</p>
      <p className="mt-3.5 text-5xl leading-[1.05] font-bold tracking-tight text-[#0f2a4f]">
        Chấm điểm thi đua <span className="block text-primary">Liên chi đoàn</span>
      </p>
    </div>
  );
}

async function LoginPanel() {
  const user = await getCurrentUser();
  return user ? <SignedInPanel user={user} /> : <SignInPanel />;
}

function SignInPanel() {
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Đăng nhập</h1>
      <LoginForm />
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
