import { isGoogleDriveLink } from "@/lib/minh-chung";

import type { DrivePreviewKind, DrivePreviewResult } from "./types";

const DRIVE_ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const PUBLISHED_PATH_PATTERN = /\/d\/e(?:\/|$)/;
const DRIVE_FILE_PATH = /^\/(?:u\/\d+\/)?file\/(?:u\/\d+\/)?d\/([^/]+)(?:\/.*)?$/;
const DOCS_FILE_PATH = /^\/(document|spreadsheets|presentation)\/(?:u\/\d+\/)?d\/([^/]+)(?:\/.*)?$/;
const DRIVE_FOLDER_PATH = /^\/drive\/(?:u\/\d+\/)?(?:mobile\/)?folders\/([^/]+)(?:\/.*)?$/;
const DRIVE_QUERY_FILE = /^\/(?:open|uc)\/?$/;
const DRIVE_FOLDERVIEW = /^\/folderview\/?$/;

interface DriveTarget { kind: DrivePreviewKind; fileId: string; baseUrl: string; }

function getResourceKey(params: URLSearchParams): string | undefined {
  for (const [key, value] of params.entries()) {
    if (key.toLowerCase() === "resourcekey") return value.trim() || undefined;
  }
  return undefined;
}

function extractTarget({ hostname, pathname, searchParams }: URL): DriveTarget | null {
  const fileMatch = pathname.match(DRIVE_FILE_PATH);
  if (fileMatch) return { kind: "file", fileId: fileMatch[1], baseUrl: `https://drive.google.com/file/d/${fileMatch[1]}/preview` };
  if (hostname === "docs.google.com") {
    const docsMatch = pathname.match(DOCS_FILE_PATH);
    return docsMatch ? { kind: "file", fileId: docsMatch[2], baseUrl: `https://docs.google.com/${docsMatch[1]}/d/${docsMatch[2]}/preview` } : null;
  }
  if (DRIVE_QUERY_FILE.test(pathname)) {
    const fileId = searchParams.get("id") ?? "";
    return fileId ? { kind: "file", fileId, baseUrl: `https://drive.google.com/file/d/${fileId}/preview` } : null;
  }
  const folderMatch = pathname.match(DRIVE_FOLDER_PATH);
  if (folderMatch) return { kind: "folder", fileId: folderMatch[1], baseUrl: "https://drive.google.com/embeddedfolderview" };
  if (DRIVE_FOLDERVIEW.test(pathname)) {
    const fileId = searchParams.get("id") ?? "";
    return fileId ? { kind: "folder", fileId, baseUrl: "https://drive.google.com/embeddedfolderview" } : null;
  }
  return null;
}

/** Chuyển link Google Drive / Google Docs thành thông tin nhúng xem trước; trả về lỗi nếu không trích được mã hợp lệ. */
export function parseDrivePreview(url: string): DrivePreviewResult {
  const trimmed = url.trim();
  if (!isGoogleDriveLink(trimmed)) {
    return { ok: false, error: "Link minh chứng phải là đường dẫn https thuộc Google Drive hoặc Google Docs." };
  }
  let parsed: URL;
  try { parsed = new URL(trimmed); } catch { return { ok: false, error: "Đường dẫn Google Drive không hợp lệ." }; }
  if (PUBLISHED_PATH_PATTERN.test(parsed.pathname)) {
    return { ok: false, error: "Không hỗ trợ link xuất bản (/d/e/...); vui lòng dùng link gốc của tài liệu." };
  }
  const target = extractTarget(parsed);
  if (!target) return { ok: false, error: "Không trích xuất được mã file hoặc thư mục từ đường dẫn Google Drive này." };
  if (!DRIVE_ID_PATTERN.test(target.fileId)) return { ok: false, error: "Mã file hoặc thư mục Google Drive không hợp lệ." };
  const embed = new URL(target.baseUrl);
  if (target.kind === "folder") embed.searchParams.set("id", target.fileId);
  const resourceKey = getResourceKey(parsed.searchParams);
  if (resourceKey) embed.searchParams.set("resourcekey", resourceKey);
  if (target.kind === "folder") embed.hash = "list";
  return { ok: true, kind: target.kind, fileId: target.fileId, embedUrl: embed.toString(), openUrl: parsed.toString() };
}
