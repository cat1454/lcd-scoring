/** Trả lời của đường kiểm tra sức khỏe; không kèm chi tiết lỗi để người ngoài không đọc được gì về máy chủ. */
export type HealthBody = { status: "ok" } | { status: "db_unavailable" };

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * Gọi thử CSDL: được thì 200, lỗi thì 503 và ghi lỗi vào nhật ký. Docker healthcheck và dịch vụ theo dõi bên ngoài
 * dựa vào mã trả về, vì trang thường vẫn trả 200 khi lỗi xảy ra sau lúc trang bắt đầu truyền.
 */
export async function healthResponse(probe: () => Promise<unknown>): Promise<Response> {
  try {
    await probe();
    return Response.json({ status: "ok" } satisfies HealthBody, { headers: NO_STORE });
  } catch (error) {
    console.error("Kiểm tra sức khỏe: không đọc được CSDL:", error);
    return Response.json({ status: "db_unavailable" } satisfies HealthBody, { status: 503, headers: NO_STORE });
  }
}
