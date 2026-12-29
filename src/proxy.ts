import { authProxy } from "@/modules/auth";

export const proxy = authProxy;

export const config = {
  // Bỏ qua file tĩnh do Next.js sinh ra; mọi đường dẫn khác đều qua kiểm tra đăng nhập.
  matcher: ["/((?!_next/static|_next/image|favicon.ico$).*)"],
};
