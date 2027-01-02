import { NAVIGATION, type Role } from "@/config/navigation";

export const LOGIN_PATH = "/dang-nhap";
const API_PREFIX = "/api";
/** Ảnh logo trong public/logos, trang đăng nhập cũng dùng nên không cần đăng nhập. */
const LOGO_PREFIX = "/logos";
/**
 * Đường dẫn mở được khi chưa đăng nhập, so đúng cả chuỗi: robots.txt, biểu tượng trang và ảnh xem trước
 * (trình duyệt, Zalo, Facebook tải khi chưa có phiên), và đường kiểm tra sức khỏe cho Docker và dịch vụ theo dõi.
 */
const PUBLIC_PATHS: ReadonlySet<string> = new Set([
  "/robots.txt",
  "/icon",
  "/icon.svg",
  "/icon.png",
  "/apple-icon",
  "/apple-icon.png",
  "/opengraph-image",
  "/opengraph-image.png",
  "/api/health",
]);
const ROLES = Object.keys(NAVIGATION) as Role[];

interface BaseUser {
  accountId: string;
  /** Tên hiện trên thanh đầu trang. */
  displayName: string;
}

export interface SchoolUnionUser extends BaseUser {
  role: "doan-truong";
  unitId: null;
}

export interface LcdUser extends BaseUser {
  role: "lcd";
  /** LCĐ của tài khoản; chỉ được đọc dữ liệu của đơn vị này. */
  unitId: string;
}

export type CurrentUser = SchoolUnionUser | LcdUser;
export type UserOf<R extends Role> = Extract<CurrentUser, { role: R }>;

/** Không đủ quyền. `status` là mã HTTP trả về khi lỗi xảy ra trong API. */
export class AccessError extends Error {
  constructor(
    readonly status: 401 | 403,
    message: string,
  ) {
    super(message);
    this.name = "AccessError";
  }
}

export function hasRole<R extends Role>(user: CurrentUser, role: R): user is UserOf<R> {
  return user.role === role;
}

/** Chặn LCĐ đụng tới dữ liệu của LCĐ khác. Gọi trước khi đọc hoặc ghi hồ sơ. */
export function assertUnitAccess(user: CurrentUser, unitId: string): void {
  if (user.role === "lcd" && user.unitId !== unitId) {
    throw new AccessError(403, "Bạn chỉ xem được hồ sơ của Liên chi đoàn mình.");
  }
}

export function homePath(role: Role): string {
  return NAVIGATION[role][0].href;
}

export type RequestDecision = { type: "allow" } | { type: "unauthorized" } | { type: "redirect"; to: string };

/** Lớp chặn đầu tiên, theo đường dẫn. Mặc định là chặn: trang và API mới thêm đều cần đăng nhập. */
export function decideRequest(pathname: string, role: Role | undefined): RequestDecision {
  if (pathname === LOGIN_PATH || PUBLIC_PATHS.has(pathname) || isInside(pathname, LOGO_PREFIX)) return { type: "allow" };
  if (!role) {
    return isInside(pathname, API_PREFIX) ? { type: "unauthorized" } : { type: "redirect", to: LOGIN_PATH };
  }
  const area = ROLES.find((candidate) => isInside(pathname, homePath(candidate)));
  return area && area !== role ? { type: "redirect", to: homePath(role) } : { type: "allow" };
}

function isInside(pathname: string, parent: string): boolean {
  return pathname === parent || pathname.startsWith(`${parent}/`);
}
