import {
  ClipboardCheck,
  FileCheck,
  History,
  LayoutDashboard,
  ListChecks,
  type LucideIcon,
  MessageSquare,
  Ruler,
  Trophy,
  Users,
} from "lucide-react";

export type Role = "doan-truong" | "lcd";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

/** Menu của từng vai trò; mục đầu tiên là trang đầu của vai trò đó. */
export const NAVIGATION: Record<Role, NavItem[]> = {
  "doan-truong": [
    { href: "/doan-truong", label: "Tổng quan", icon: LayoutDashboard },
    { href: "/doan-truong/tai-khoan", label: "Tài khoản Liên chi đoàn", icon: Users },
    { href: "/doan-truong/thang-diem", label: "Thang điểm", icon: Ruler },
    { href: "/doan-truong/tham-dinh", label: "Thẩm định", icon: ClipboardCheck },
    { href: "/doan-truong/xep-loai", label: "Xếp loại", icon: Trophy },
    { href: "/doan-truong/lich-su", label: "Lịch sử", icon: History },
  ],
  lcd: [
    { href: "/lcd", label: "Bộ tiêu chí", icon: ListChecks },
    { href: "/lcd/tu-cham", label: "Tự chấm và gửi", icon: FileCheck },
    { href: "/lcd/phan-hoi", label: "Phản hồi", icon: MessageSquare },
    { href: "/lcd/ket-qua", label: "Kết quả", icon: Trophy },
  ],
};

/** Mục menu đang mở. Trang đầu chỉ khớp đúng đường dẫn, vì mọi mục khác đều nằm dưới nó. */
export function findActiveItem(role: Role, pathname: string): NavItem | undefined {
  const [home, ...sections] = NAVIGATION[role];
  if (pathname === home.href) return home;
  return sections.find(({ href }) => pathname === href || pathname.startsWith(`${href}/`));
}
