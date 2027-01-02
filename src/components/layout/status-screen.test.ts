import { SearchX } from "lucide-react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { NotFoundScreen } from "./not-found-screen";
import { StatusScreen } from "./status-screen";

describe("khung báo trạng thái", () => {
  it("trang không tìm thấy có tiêu đề tiếng Việt và liên kết về trang chính của vai trò", () => {
    const html = renderToStaticMarkup(NotFoundScreen({ homeHref: "/lcd" }));
    expect(html).toContain("Không tìm thấy trang");
    expect(html).toContain('href="/lcd"');
  });

  it("không có ghi chú thì không vẽ dòng trống", () => {
    const html = renderToStaticMarkup(StatusScreen({ icon: SearchX, title: "A", description: "B" }));
    expect(html).not.toContain("text-xs");
  });
});
