import { NextResponse } from "next/server";

import { decideRequest } from "./access";
import { auth } from "./auth";

/**
 * Chỉ đọc cookie phiên, không hỏi CSDL. Trang, server action và API vẫn phải tự gọi
 * requirePageUser, requireUser hoặc withUser.
 */
export const authProxy = auth((request) => {
  const decision = decideRequest(request.nextUrl.pathname, request.auth?.account.role);
  switch (decision.type) {
    case "allow":
      return NextResponse.next();
    case "unauthorized":
      return NextResponse.json({ error: "Bạn chưa đăng nhập hoặc phiên đã hết hạn." }, { status: 401 });
    case "redirect":
      return NextResponse.redirect(new URL(decision.to, request.nextUrl));
  }
});
