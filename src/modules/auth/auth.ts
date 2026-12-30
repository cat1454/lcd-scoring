import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";

import type { Role } from "@/config/navigation";
import { db } from "@/prisma/db";

import { LOGIN_PATH } from "./access";
import type { SessionAccount } from "./accounts";
import { limitedAuthenticate } from "./limited-authenticate";

/** Phiên hết hạn khi không dùng trong khoảng này; mỗi lần mở trang thì tính lại. */
const SESSION_MAX_AGE_SECONDS = 12 * 60 * 60;

declare module "next-auth" {
  interface User extends Omit<SessionAccount, "accountId"> {
    id?: string;
  }
  interface Session {
    account: SessionAccount;
  }
}

export const { auth, signIn, signOut } = NextAuth({
  // Ứng dụng chạy sau Nginx nên lấy tên miền và giao thức từ header Nginx chuyển vào.
  trustHost: true,
  session: { strategy: "jwt", maxAge: SESSION_MAX_AGE_SECONDS },
  pages: { signIn: LOGIN_PATH },
  providers: [
    Credentials({
      credentials: { username: {}, password: {} },
      async authorize({ username, password }, { headers }) {
        if (typeof username !== "string" || typeof password !== "string") return null;
        const account = await limitedAuthenticate(db, { username, password, headers });
        return account && { id: account.accountId, role: account.role, passwordVersion: account.passwordVersion };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      return user ? { ...token, role: user.role, passwordVersion: user.passwordVersion } : token;
    },
    session({ session, token }) {
      const account = {
        accountId: token.sub as string,
        role: token.role as Role,
        passwordVersion: token.passwordVersion as string,
      };
      return { expires: session.expires, account };
    },
  },
});
