"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";

import { LOGIN_PATH } from "./access";
import { signIn, signOut } from "./auth";
import { TooManyFailuresError } from "./limited-authenticate";

const MS_PER_MINUTE = 60_000;

export interface SignInState {
  /** Tên đăng nhập vừa nhập, để điền lại khi báo lỗi. */
  username: string;
  error?: string;
}

export async function signInAction(_previous: SignInState, formData: FormData): Promise<SignInState> {
  const username = textOf(formData, "username").trim();
  const password = textOf(formData, "password");
  if (!username || !password) return { username, error: "Nhập đủ tên đăng nhập và mật khẩu." };

  try {
    await signIn("credentials", { username, password, redirect: false });
  } catch (error) {
    if (!(error instanceof AuthError)) throw error;
    if (error instanceof TooManyFailuresError) {
      const minutes = Math.ceil(error.waitMs / MS_PER_MINUTE);
      return { username, error: `Đăng nhập sai quá nhiều lần. Thử lại sau ${minutes} phút.` };
    }
    // Auth.js đã ghi chi tiết lỗi ra log máy chủ.
    return {
      username,
      error:
        error.type === "CredentialsSignin"
          ? "Tên đăng nhập hoặc mật khẩu không đúng."
          : "Hệ thống đang gặp lỗi, chưa đăng nhập được. Thử lại sau ít phút.",
    };
  }
  redirect("/");
}

export async function signOutAction(): Promise<void> {
  await signOut({ redirect: false });
  redirect(LOGIN_PATH);
}

function textOf(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}
