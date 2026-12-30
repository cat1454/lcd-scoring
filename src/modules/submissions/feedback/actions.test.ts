import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const requireUser = vi.fn();
class AccessError extends Error {}

// Vitest không nạp được next-auth; ở đây chỉ cần biết người dùng có quyền hay không.
vi.mock("@/modules/auth", () => ({ AccessError, requireUser }));

const { checkResendAction } = await import("./actions");
const { countPendingSupplements } = await import("./queries");

describe("gửi lại hồ sơ mẫu", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date("2026-12-30T00:00:00Z") });
    requireUser.mockReset().mockResolvedValue({ role: "lcd", unitId: "khoa-a" });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("nhận khi còn hạn và đã bổ sung ít nhất một điều kiện", async () => {
    expect(await checkResendAction()).toEqual({ ok: true });
    expect(requireUser).toHaveBeenCalledWith("lcd");
  });

  it("từ chối sau hạn bổ sung, tính theo giờ máy chủ", async () => {
    vi.setSystemTime(new Date("2027-04-01T00:00:00+07:00"));
    expect(await checkResendAction()).toEqual({ ok: false, error: expect.stringMatching(/hết hạn bổ sung/) });
  });

  it("không có quyền thì từ chối kèm lý do", async () => {
    requireUser.mockRejectedValue(new AccessError("Bạn chưa đăng nhập."));
    expect(await checkResendAction()).toEqual({ ok: false, error: "Bạn chưa đăng nhập." });
  });

  it("lỗi hệ thống thì báo chung, không lộ chi tiết", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    requireUser.mockRejectedValue(new Error("mật khẩu CSDL sai"));
    expect(await checkResendAction()).toEqual({ ok: false, error: "Hệ thống đang gặp lỗi. Thử lại sau ít phút." });
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });

  it("số trên menu chỉ đếm điều kiện chưa bổ sung và còn hạn", async () => {
    expect(await countPendingSupplements()).toBe(1);
    vi.setSystemTime(new Date("2027-04-01T00:00:00+07:00"));
    expect(await countPendingSupplements()).toBe(0);
  });
});
