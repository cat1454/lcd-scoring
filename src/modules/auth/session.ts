import { io } from "next/cache";
import { redirect } from "next/navigation";
import { cache } from "react";

import type { Role } from "@/config/navigation";
import { db } from "@/prisma/db";

import { AccessError, hasRole, homePath, LOGIN_PATH, type CurrentUser, type UserOf } from "./access";
import { findCurrentUser } from "./accounts";
import { auth } from "./auth";

/** Người đang đăng nhập, đã đối chiếu với CSDL. Trong một lần dựng trang chỉ đọc một lần. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  // Auth.js sinh số ngẫu nhiên khi đọc phiên, nên phải chờ tới lúc có yêu cầu thật, không dựng sẵn được.
  await io();
  const session = await auth();
  return session && findCurrentUser(db, session.account);
});

/** Dùng trong server action và API: ném AccessError khi chưa đăng nhập hoặc sai vai trò. */
export async function requireUser<R extends Role = Role>(role?: R): Promise<UserOf<R>> {
  const user = await getCurrentUser();
  if (!user) throw new AccessError(401, "Bạn chưa đăng nhập hoặc phiên đã hết hạn.");
  if (role && !hasRole(user, role)) throw new AccessError(403, "Tài khoản của bạn không dùng được chức năng này.");
  return user as UserOf<R>;
}

/** Dùng trong trang và layout: chuyển về trang đăng nhập, hoặc về trang đầu của đúng vai trò. */
export async function requirePageUser<R extends Role>(role: R): Promise<UserOf<R>> {
  const user = await getCurrentUser();
  if (!user) redirect(LOGIN_PATH);
  if (!hasRole(user, role)) redirect(homePath(user.role));
  return user;
}

export async function redirectToHome(): Promise<never> {
  const user = await getCurrentUser();
  redirect(user ? homePath(user.role) : LOGIN_PATH);
}
