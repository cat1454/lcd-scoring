import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/lcd" }));

const { AppShell } = await import("./app-shell");

const render = (years: string[]) =>
  renderToStaticMarkup(
    AppShell({ role: "lcd", accountName: "Khoa A", years, currentStep: 1, signOutAction: async () => {}, children: null }),
  );

describe("ô năm học ở menu", () => {
  it("có năm học thì hiện ô chọn", () => {
    expect(render(["2027–2028"])).toContain("Năm học 2027–2028");
  });

  it("chưa có năm học nào thì không hiện ô chọn trống", () => {
    expect(render([])).not.toContain("<select");
  });
});
