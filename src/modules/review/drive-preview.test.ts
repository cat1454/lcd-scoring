import { describe, expect, it } from "vitest";

import { parseDrivePreview } from "./drive-preview";

describe("parseDrivePreview — đường dẫn hợp lệ", () => {
  it.each([
    ["file Drive thường", "https://drive.google.com/file/d/Abc_123-x/view?usp=sharing", "file", "Abc_123-x", "https://drive.google.com/file/d/Abc_123-x/preview"],
    ["file Drive /file/u/0/d/", "https://drive.google.com/file/u/0/d/File01/view", "file", "File01", "https://drive.google.com/file/d/File01/preview"],
    ["file Drive /u/1/file/d/", "https://drive.google.com/u/1/file/d/File02/view", "file", "File02", "https://drive.google.com/file/d/File02/preview"],
    ["file trên docs.google.com", "https://docs.google.com/file/d/File03/edit", "file", "File03", "https://drive.google.com/file/d/File03/preview"],
    ["file Drive /open", "https://drive.google.com/open?id=Open_01", "file", "Open_01", "https://drive.google.com/file/d/Open_01/preview"],
    ["file Drive /uc", "https://drive.google.com/uc?export=download&id=Uc_01", "file", "Uc_01", "https://drive.google.com/file/d/Uc_01/preview"],
    ["Google Docs", "https://docs.google.com/document/d/Doc_01/edit", "file", "Doc_01", "https://docs.google.com/document/d/Doc_01/preview"],
    ["Google Sheets có /u/2/", "https://docs.google.com/spreadsheets/u/2/d/Sheet_01/edit#gid=0", "file", "Sheet_01", "https://docs.google.com/spreadsheets/d/Sheet_01/preview"],
    ["Google Slides", "https://docs.google.com/presentation/d/Slide_01/present", "file", "Slide_01", "https://docs.google.com/presentation/d/Slide_01/preview"],
    ["thư mục Drive", "https://drive.google.com/drive/folders/Dir_01?usp=sharing", "folder", "Dir_01", "https://drive.google.com/embeddedfolderview?id=Dir_01#list"],
    ["thư mục di động /u/0/mobile/", "https://drive.google.com/drive/u/0/mobile/folders/Dir_02", "folder", "Dir_02", "https://drive.google.com/embeddedfolderview?id=Dir_02#list"],
    ["thư mục /folderview", "https://drive.google.com/folderview?id=Dir_03", "folder", "Dir_03", "https://drive.google.com/embeddedfolderview?id=Dir_03#list"],
  ] as const)("phân tích %s", (_label, input, kind, fileId, embedUrl) => {
    expect(parseDrivePreview(input)).toEqual({ ok: true, kind, fileId, embedUrl, openUrl: input });
  });

  it.each([
    ["file giữ resourcekey và chuẩn hóa openUrl", "  https://DRIVE.google.com/file/d/F1/view?resourcekey=0-key_1&usp=sharing  ", "https://drive.google.com/file/d/F1/preview?resourcekey=0-key_1", "https://drive.google.com/file/d/F1/view?resourcekey=0-key_1&usp=sharing"],
    ["Docs mã hóa an toàn resourcekey", "https://docs.google.com/document/d/D1/edit?resourcekey=0-a%26b", "https://docs.google.com/document/d/D1/preview?resourcekey=0-a%26b", "https://docs.google.com/document/d/D1/edit?resourcekey=0-a%26b"],
    ["thư mục đặt resourcekey trước #list", "https://drive.google.com/drive/folders/Dir1?resourcekey=0-dir", "https://drive.google.com/embeddedfolderview?id=Dir1&resourcekey=0-dir#list", "https://drive.google.com/drive/folders/Dir1?resourcekey=0-dir"],
    ["bỏ qua resourcekey rỗng", "https://drive.google.com/file/d/F2/view?resourcekey=%20", "https://drive.google.com/file/d/F2/preview", "https://drive.google.com/file/d/F2/view?resourcekey=%20"],
  ])("xử lý %s", (_label, input, embedUrl, openUrl) => {
    expect(parseDrivePreview(input)).toMatchObject({ ok: true, embedUrl, openUrl });
  });
});

describe("parseDrivePreview — đường dẫn bị từ chối", () => {
  it.each([
    ["ngoài Google Drive", "https://example.com/file/d/abc/view"],
    ["không dùng https", "http://drive.google.com/file/d/abc/view"],
    ["chuỗi rỗng", ""],
    ["My Drive không có mã", "https://drive.google.com/drive/my-drive"],
    ["Google Forms", "https://docs.google.com/forms/d/Form_01/viewform"],
    ["/open thiếu id", "https://drive.google.com/open?usp=sharing"],
    ["/open trên docs.google.com", "https://docs.google.com/open?id=File_01"],
    ["link xuất bản Docs /d/e/...", "https://docs.google.com/document/d/e/2PACX-1vTest/pub"],
    ["link xuất bản Sheets /u/0/d/e/...", "https://docs.google.com/spreadsheets/u/0/d/e/2PACX-1vTest/pubhtml"],
    ["link /d/e/... trên Drive", "https://drive.google.com/file/d/e/2PACX-1vTest/view"],
    ["mã chứa ký tự không hợp lệ", "https://drive.google.com/file/d/bad%20id/view"],
    ["mã query chứa ký tự đặc biệt", "https://drive.google.com/open?id=bad*id"],
  ])("từ chối %s", (_label, input) => {
    const result = parseDrivePreview(input);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.trim().length).toBeGreaterThan(0);
  });
});
