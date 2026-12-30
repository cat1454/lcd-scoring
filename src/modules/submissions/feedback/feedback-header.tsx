"use client";

import { useState, useTransition } from "react";
import { Send } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";

import { checkResendAction, type ResendResult } from "./actions";
import { hasOpenSupplement, type SupplementSummary } from "./supplement";

async function checkOnServer(): Promise<ResendResult> {
  try {
    return await checkResendAction();
  } catch (cause) {
    console.error(cause);
    return { ok: false, error: "Chưa nhận được trả lời từ máy chủ. Kiểm tra mạng hoặc đăng nhập lại rồi thử lại." };
  }
}

/** Tiêu đề màn kèm nút gửi lại; không còn điều kiện nào gửi lại được thì không có nút. */
export function FeedbackHeader({ summary }: { summary: SupplementSummary }) {
  const [result, setResult] = useState<ResendResult>();
  const [isPending, startTransition] = useTransition();
  const canSupplement = hasOpenSupplement(summary);

  const resend = () => {
    setResult(undefined);
    startTransition(async () => setResult(await checkOnServer()));
  };

  return (
    <>
      <PageHeader
        title="Phản hồi từ Đoàn trường"
        description={
          canSupplement
            ? `Hồ sơ được trả lại để bổ sung · ${summary.pending} điều kiện chưa bổ sung`
            : "Không có điều kiện nào cần bổ sung"
        }
        actions={
          canSupplement && (
            <Button onClick={resend} disabled={isPending}>
              <Send className="size-4" aria-hidden />
              {isPending ? "Đang kiểm tra…" : "Gửi lại hồ sơ"}
            </Button>
          )
        }
      />
      <div aria-live="polite">
        {result?.ok && (
          <p className="mb-6 rounded-xl bg-info-soft px-5 py-3 text-sm text-info">
            Hồ sơ gửi lại được. Đây là bản thử nên chưa gửi tới Đoàn trường.
          </p>
        )}
        {result && !result.ok && (
          <FieldError className="mb-6 rounded-xl bg-danger-soft px-5 py-3">{result.error}</FieldError>
        )}
      </div>
    </>
  );
}
