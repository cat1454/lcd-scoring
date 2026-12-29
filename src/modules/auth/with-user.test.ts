import { beforeEach, describe, expect, it, vi } from "vitest";

import type { CurrentUser } from "./access";
import { assertUnitAccess } from "./access";

const { auth, findCurrentUser } = vi.hoisted(() => ({ auth: vi.fn(), findCurrentUser: vi.fn() }));
vi.mock("./auth", () => ({ auth }));
vi.mock("./accounts", () => ({ findCurrentUser }));
vi.mock("@/prisma/db", () => ({ db: {} }));

const { withUser } = await import("./with-user");

const lcdUser: CurrentUser = { accountId: "1", displayName: "LCĐ khoa Điện", role: "lcd", unitId: "lcd-dien" };
const request = new Request("http://localhost/api/ho-so");
const handler = vi.fn(() => Response.json({ ok: true }));

function signInAs(user: CurrentUser | null) {
  auth.mockResolvedValue(user && { account: { accountId: user.accountId } });
  findCurrentUser.mockResolvedValue(user);
}

beforeEach(() => vi.clearAllMocks());

describe("withUser", () => {
  it("chưa đăng nhập thì trả 401 và không chạy API", async () => {
    signInAs(null);
    const response = await withUser(handler)(request, {});
    expect(response.status).toBe(401);
    expect(handler).not.toHaveBeenCalled();
  });

  it("phiên còn nhưng tài khoản đã xóa hoặc đổi mật khẩu thì trả 401", async () => {
    auth.mockResolvedValue({ account: { accountId: "1" } });
    findCurrentUser.mockResolvedValue(null);
    expect((await withUser(handler)(request, {})).status).toBe(401);
    expect(handler).not.toHaveBeenCalled();
  });

  it("sai vai trò thì trả 403 và không chạy API", async () => {
    signInAs(lcdUser);
    expect((await withUser(handler, "doan-truong")(request, {})).status).toBe(403);
    expect(handler).not.toHaveBeenCalled();
  });

  it("LCĐ gọi API đọc hồ sơ LCĐ khác thì trả 403", async () => {
    signInAs(lcdUser);
    const readDossier = withUser((_request, user, { unitId }: { unitId: string }) => {
      assertUnitAccess(user, unitId);
      return Response.json({ unitId });
    });
    expect((await readDossier(request, { unitId: "lcd-cntt" })).status).toBe(403);
    expect((await readDossier(request, { unitId: "lcd-dien" })).status).toBe(200);
  });

  it("lỗi khác không bị nuốt", async () => {
    signInAs(lcdUser);
    const broken = withUser(() => {
      throw new Error("hỏng");
    });
    await expect(broken(request, {})).rejects.toThrow("hỏng");
  });
});
