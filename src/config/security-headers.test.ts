import { describe, expect, it } from "vitest";

import nextConfig from "../../next.config";
import { HSTS_HEADER, SECURITY_HEADERS, securityHeaderRules } from "./security-headers";

const keysOf = (headers: readonly { key: string }[]) => headers.map(({ key }) => key);

describe("header bảo mật", () => {
  it("có đủ header chặn nhúng khung, đoán loại file, lộ đường dẫn và lập chỉ mục", () => {
    expect(keysOf(SECURITY_HEADERS)).toEqual([
      "Content-Security-Policy",
      "X-Frame-Options",
      "X-Content-Type-Options",
      "Referrer-Policy",
      "Permissions-Policy",
      "X-Robots-Tag",
    ]);
    expect(SECURITY_HEADERS.find(({ key }) => key === "Content-Security-Policy")?.value).toBe("frame-ancestors 'none'");
    expect(SECURITY_HEADERS.find(({ key }) => key === "X-Robots-Tag")?.value).toBe("noindex, nofollow");
  });

  it("HSTS chỉ gửi khi yêu cầu đến qua HTTPS", () => {
    const rules = securityHeaderRules();
    const hstsRules = rules.filter((rule) => keysOf(rule.headers).includes(HSTS_HEADER.key));
    expect(hstsRules).toEqual([
      { source: "/:path*", has: [{ type: "header", key: "x-forwarded-proto", value: "https" }], headers: [HSTS_HEADER] },
    ]);
    expect(rules.find((rule) => !rule.has)?.headers).not.toContainEqual(HSTS_HEADER);
  });

  it("next.config.ts dùng đúng các luật trên và tắt X-Powered-By", async () => {
    expect(nextConfig.poweredByHeader).toBe(false);
    expect(await nextConfig.headers?.()).toEqual(securityHeaderRules());
  });
});
