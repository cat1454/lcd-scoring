import { useState, useTransition, type SubmitEvent } from "react";

import type { ActionResult } from "./actions";

/** Gửi form tới server action, giữ nguyên chữ đã nhập khi có lỗi. */
export function useSubmit<T>(action: (formData: FormData) => Promise<ActionResult<T>>, onSuccess: (value: T) => void) {
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    setError(undefined);
    startTransition(async () => {
      try {
        const result = await action(formData);
        if (!result.ok) return setError(result.error);
        form.reset();
        onSuccess(result.value);
      } catch (cause) {
        console.error(cause);
        setError("Mất kết nối nên chưa rõ đã lưu hay chưa. Tải lại trang để kiểm tra.");
      }
    });
  };

  return { error, isPending, handleSubmit };
}
