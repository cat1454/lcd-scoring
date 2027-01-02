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
  /** Nhóm trên menu; các mục cùng nhóm đứng liền nhau. */
  group: string;
  /** Trang con không nằm dưới `href` nhưng vẫn thuộc mục này. */
  childPaths?: string[];
}

/** Menu của từng vai trò; mục đầu tiên là trang đầu của vai trò đó. */
export const NAVIGATION: Record<Role, NavItem[]> = {
  "doan-truong": [
    { href: "/doan-truong", label: "Tổng quan", icon: LayoutDashboard, group: "Điều hành" },
    { href: "/doan-truong/tham-dinh", label: "Thẩm định", icon: ClipboardCheck, group: "Điều hành" },
    { href: "/doan-truong/xep-loai", label: "Xếp loại", icon: Trophy, group: "Điều hành" },
    { href: "/doan-truong/thang-diem", label: "Thang điểm", icon: Ruler, group: "Thiết lập" },
    { href: "/doan-truong/tai-khoan", label: "Tài khoản Liên chi đoàn", icon: Users, group: "Thiết lập" },
    { href: "/doan-truong/lich-su", label: "Lịch sử", icon: History, group: "Lưu trữ" },
  ],
  lcd: [
    { href: "/lcd", label: "Bộ tiêu chí", icon: ListChecks, group: "Hồ sơ năm nay", childPaths: ["/lcd/ke-khai"] },
    { href: "/lcd/tu-cham", label: "Tự chấm và gửi", icon: FileCheck, group: "Hồ sơ năm nay" },
    { href: "/lcd/phan-hoi", label: "Phản hồi", icon: MessageSquare, group: "Hồ sơ năm nay" },
    { href: "/lcd/ket-qua", label: "Kết quả", icon: Trophy, group: "Hồ sơ năm nay" },
  ],
};

/** Mục menu đang mở. Trang đầu chỉ khớp đúng đường dẫn, vì mọi mục khác đều nằm dưới nó. */
export function findActiveItem(role: Role, pathname: string): NavItem | undefined {
  const [home, ...sections] = NAVIGATION[role];
  if (pathname === home.href || isUnder(pathname, home.childPaths)) return home;
  return sections.find(({ href, childPaths }) => isUnder(pathname, [href, ...(childPaths ?? [])]));
}

function isUnder(pathname: string, paths: string[] = []): boolean {
  return paths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

/** Gom mục menu theo nhóm, giữ thứ tự xuất hiện. */
export function groupNavigation(role: Role): { group: string; items: NavItem[] }[] {
  const groups: { group: string; items: NavItem[] }[] = [];
  for (const item of NAVIGATION[role]) {
    const last = groups.at(-1);
    if (last?.group === item.group) last.items.push(item);
    else groups.push({ group: item.group, items: [item] });
  }
  return groups;
}
