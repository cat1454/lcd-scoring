"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";

import type { Credentials } from "./lcd-accounts";

interface PasswordNoticeProps {
  credentials: Credentials;
  onClose: () => void;
}

/** Mật khẩu vừa sinh. CSDL chỉ giữ bản băm nên đóng khung này là không xem lại được. */
export function PasswordNotice({ credentials: { unitName, username, password }, onClose }: PasswordNoticeProps) {
  const ref = useRef<HTMLElement>(null);
  const [copyResult, setCopyResult] = useState<"copied" | "failed">();

  // Nút vừa bấm có thể nằm cuối trang; đưa người dùng tới mật khẩu.
  useEffect(() => ref.current?.focus(), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`Tên đăng nhập: ${username}\nMật khẩu: ${password}`);
      setCopyResult("copied");
    } catch {
      setCopyResult("failed"); // trình duyệt chặn khi trang không chạy https
    }
  };

  return (
    <section
      ref={ref}
      tabIndex={-1}
      aria-label={`Mật khẩu của ${unitName}`}
      className="mb-4 flex flex-wrap items-center gap-x-8 gap-y-3 rounded-xl border border-success bg-success-soft px-5 py-4 text-sm outline-none"
    >
      <div className="min-w-0 flex-1">
        <h2 className="font-semibold">Mật khẩu của {unitName}</h2>
        <p className="text-muted-foreground">Chỉ hiện một lần. Chép lại và gửi cho Liên chi đoàn trước khi đóng.</p>
      </div>
      <dl className="flex gap-8">
        <div>
          <dt className="text-muted-foreground">Tên đăng nhập</dt>
          <dd className="font-mono font-semibold">{username}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Mật khẩu</dt>
          <dd className="font-mono font-semibold select-all">{password}</dd>
        </div>
      </dl>
      <div className="flex gap-2">
        <Button variant="outline" onClick={copy}>
          {copyResult === "copied" ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
          {copyResult === "copied" ? "Đã sao chép" : "Sao chép"}
        </Button>
        <Button variant="ghost" onClick={onClose}>Đóng</Button>
      </div>
      {copyResult === "failed" && (
        <p role="alert" className="w-full text-danger">Trình duyệt không cho sao chép. Hãy bôi đen mật khẩu rồi chép tay.</p>
      )}
    </section>
  );
}
