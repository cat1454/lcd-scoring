import { describe, expect, it, vi } from "vitest";

import { healthResponse } from "./check";

describe("đường kiểm tra sức khỏe", () => {
  it("đọc được CSDL thì trả 200 và không cho lưu đệm", async () => {
    const response = await healthResponse(async () => null);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ status: "ok" });
  });

  it("CSDL lỗi thì trả 503, không lộ nội dung lỗi và ghi nhật ký", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await healthResponse(async () => {
      throw new Error("connect ECONNREFUSED 127.0.0.1:5433 mật khẩu sai");
    });
    expect(response.status).toBe(503);
    const body = await response.text();
    expect(JSON.parse(body)).toEqual({ status: "db_unavailable" });
    expect(body).not.toContain("5433");
    expect(logged).toHaveBeenCalledOnce();
    logged.mockRestore();
  });
});
