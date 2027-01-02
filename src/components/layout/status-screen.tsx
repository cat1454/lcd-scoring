import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface StatusScreenProps {
  icon: LucideIcon;
  title: string;
  description: string;
  /** Nút hoặc liên kết bên dưới câu giải thích. */
  actions?: ReactNode;
  /** Dòng chữ nhỏ cuối khung, ví dụ mã lỗi để đối chiếu nhật ký. */
  note?: ReactNode;
}

/** Khung báo trạng thái cả màn: không tìm thấy trang, lỗi hệ thống. Cùng kiểu với PendingScreen. */
export function StatusScreen({ icon: Icon, title, description, actions, note }: StatusScreenProps) {
  return (
    <div className="surface flex flex-col items-center px-6 py-14 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
        <Icon className="size-6" aria-hidden />
      </span>
      <h1 className="mt-4 text-lg font-bold">{title}</h1>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">{description}</p>
      {actions && <div className="mt-6 flex flex-wrap justify-center gap-2.5">{actions}</div>}
      {note && <p className="mt-6 text-xs text-muted-foreground">{note}</p>}
    </div>
  );
}

/** Đặt StatusScreen giữa trang khi không có khung menu (đường dẫn ngoài hai khu vực, lỗi ở layout). */
export function StandaloneStatus({ children }: { children: ReactNode }) {
  return (
    <main id="noi-dung" className="flex flex-1 items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-lg">{children}</div>
    </main>
  );
}
