import type { ActionError } from "./actions";

/** Chờ trả lời của action; mất mạng hoặc hết phiên thì đổi thành câu cho người dùng. */
export async function receiveReply<T>(reply: Promise<T>): Promise<T | ActionError> {
  try {
    return await reply;
  } catch (cause) {
    console.error(cause);
    return { ok: false, error: "Chưa nhận được trả lời từ máy chủ. Kiểm tra mạng hoặc đăng nhập lại rồi thử lại." };
  }
}
