import { describe, expect, it } from "vitest";

import { getDeclarationVersion, hasSameContent } from "./declaration-version";
import type { ConditionEntry } from "./types";

const link = (name: string, evidenceNames = ["approved_plan"]) => ({ url: `https://drive.google.com/${name}`, evidenceNames });
const RUN = { id: "a1", name: "Giải chạy", heldOn: "2026-11-15" };
const ENTRY: ConditionEntry = { participationMode: "self_organized", links: [link("ke-hoach")], activities: [RUN] };

describe("getDeclarationVersion", () => {
  it("không đổi khi chỉ điểm tự chấm đổi, hoặc trường trống bị bỏ đi trên đường gửi", () => {
    const version = getDeclarationVersion(ENTRY);
    expect(getDeclarationVersion({ ...ENTRY, selfScore: 3 })).toBe(version);
    expect(getDeclarationVersion({ ...ENTRY, activities: [{ ...RUN, postUrl: undefined }] })).toBe(version);
    expect(getDeclarationVersion({ links: [], activities: [], participationMode: undefined })).toBe(
      getDeclarationVersion({ links: [], activities: [] }),
    );
  });

  it.each<[string, Partial<ConditionEntry>]>([
    ["hình thức", { participationMode: "joined" }],
    ["link", { links: [link("khac")] }],
    ["loại minh chứng của link", { links: [link("ke-hoach", [])] }],
    ["danh sách hoạt động", { activities: [] }],
    ["tên hoạt động", { activities: [{ ...RUN, name: "Giải chạy bộ" }] }],
    ["ngày tổ chức", { activities: [{ ...RUN, heldOn: "2026-11-16" }] }],
    ["link bài đăng", { activities: [{ ...RUN, postUrl: "https://facebook.com/1" }] }],
  ])("đổi khi đổi %s", (_case, changes) => {
    expect(getDeclarationVersion({ ...ENTRY, ...changes })).not.toBe(getDeclarationVersion(ENTRY));
  });
});

describe("hasSameContent", () => {
  it("bỏ qua mã hoạt động và thứ tự, vì bản gửi lên chưa có mã thật", () => {
    const sent: ConditionEntry = {
      links: [link("a"), link("b")], activities: [{ ...RUN, id: "new-1" }, { ...RUN, id: "new-2", name: "Hội thao" }],
    };
    const stored: ConditionEntry = {
      links: [link("b"), link("a")], activities: [{ ...RUN, id: "x", name: "Hội thao" }, { ...RUN, id: "y" }], selfScore: 1,
    };
    expect(hasSameContent(stored, sent)).toBe(true);
    expect(hasSameContent({ ...stored, links: [link("a")] }, sent)).toBe(false);
  });
});
