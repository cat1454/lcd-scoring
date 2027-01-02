import { connection } from "next/server";

import { db } from "@/prisma/db";

import { healthResponse } from "./check";

/** GET /api/health: mở được khi chưa đăng nhập (xem PUBLIC_PATHS trong module auth). */
export async function GET(): Promise<Response> {
  // Luôn hỏi CSDL lúc có yêu cầu, không dựng sẵn khi build.
  await connection();
  return healthResponse(() => db.orm.public.Unit.first());
}
