import type { Role } from "@/config/navigation";

import { AccessError, type UserOf } from "./access";
import { requireUser } from "./session";

type ApiHandler<R extends Role, Context> = (
  request: Request,
  user: UserOf<R>,
  context: Context,
) => Response | Promise<Response>;

/** Bọc mọi route handler trong src/app/api: kiểm tra đăng nhập và vai trò trước, đổi AccessError thành mã 401, 403. */
export function withUser<Context, R extends Role = Role>(handler: ApiHandler<R, Context>, role?: R) {
  return async (request: Request, context: Context): Promise<Response> => {
    try {
      return await handler(request, await requireUser(role), context);
    } catch (error) {
      if (error instanceof AccessError) return Response.json({ error: error.message }, { status: error.status });
      throw error;
    }
  };
}
