import { Hammer } from "lucide-react";

/** Nội dung tạm cho màn chưa làm. Khi làm màn thật thì thay bằng component của module. */
export function PendingScreen() {
  return (
    <div className="surface flex flex-col items-center px-6 py-14 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
        <Hammer className="size-6" aria-hidden />
      </span>
      <p className="mt-4 font-bold">Màn này đang được làm</p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        Các mục khác trên menu vẫn dùng được bình thường.
      </p>
    </div>
  );
}
