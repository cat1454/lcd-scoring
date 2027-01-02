import { isSameActivity } from "./activity-warnings";
import { FANPAGE_LINK, getRequiredEvidence, LINK_OR_PHOTO } from "./completeness";
import { checkDriveLink, checkPostLink } from "./evidence-link";
import type { Activity, Condition, ConditionEntry, EvidenceCode, EvidenceLink } from "./types";

/** Một dòng hoạt động đang nhập; ô chưa nhập là chuỗi rỗng. */
export interface ActivityDraft {
  id: string;
  name: string;
  heldOn: string;
  postUrl: string;
}

export interface DeclarationDraft {
  participationMode?: string;
  activities: ActivityDraft[];
  links: EvidenceLink[];
}

/** Dữ liệu màn Kê khai gửi lên khi lưu. */
export interface DeclarationSubmission extends DeclarationDraft {
  /** `getDeclarationVersion` của bản đang lưu lúc mở màn, để không xóa mất phần người khác vừa lưu. */
  openedVersion: string;
}

/** Lỗi theo ô, khóa dạng "activities.0.name", "links.1" hoặc "participationMode". */
export type FieldErrors = Record<string, string>;

/** Những phần form phải hỏi, suy ra từ cấu hình của điều kiện. */
export interface DeclarationFields {
  /** Thiếu hoạt động thì chưa đủ minh chứng. */
  needsActivity: boolean;
  showsPostLink: boolean;
  /** Link bài đăng hoặc hình ảnh, nộp một trong hai là đủ. */
  acceptsPostOrPhoto: boolean;
  /** Các loại nộp bằng link Drive; rỗng là không hỏi link Drive. */
  driveEvidence: EvidenceCode[];
}

/** null: chưa chọn hình thức, hoặc hình thức đã chọn không cần minh chứng. */
export function getDeclarationFields(
  condition: Condition,
  participationMode: string | undefined,
): DeclarationFields | null {
  const required = getRequiredEvidence(condition, participationMode);
  if (!required || (condition.modes && required.length === 0)) return null;
  return {
    needsActivity: required.length === 0 || required.includes(FANPAGE_LINK),
    showsPostLink: required.length > 0,
    acceptsPostOrPhoto: required.includes(LINK_OR_PHOTO),
    driveEvidence: required.filter((code) => code !== FANPAGE_LINK),
  };
}

const BLANK_ID = /^new-(\d+)$/;

/** Mã tính từ các dòng đang có, nên không trùng dù phần hoạt động bị ẩn rồi hiện lại. */
export function createBlankActivity(existing: Pick<ActivityDraft, "id">[]): ActivityDraft {
  const numbers = existing.map(({ id }) => Number(BLANK_ID.exec(id)?.[1] ?? 0));
  return { id: `new-${Math.max(0, ...numbers) + 1}`, name: "", heldOn: "", postUrl: "" };
}

/**
 * Đổi mã của các dòng đã gửi đi lưu sang mã trong CSDL, giữ nguyên phần người dùng sửa tiếp trong lúc chờ.
 * Không đổi thì lần lưu sau tạo thêm một hoạt động nữa.
 */
export function adoptSavedIds(rows: ActivityDraft[], sent: ActivityDraft[], saved: Activity[]): ActivityDraft[] {
  return rows.map((row) => {
    const sentRow = sent.find(({ id }) => id === row.id);
    const savedRow = sentRow && saved.find((activity) => isSameActivity(activity, sentRow));
    return savedRow ? { ...row, id: savedRow.id } : row;
  });
}

const isBlank = ({ name, heldOn, postUrl }: ActivityDraft) => !name.trim() && !heldOn && !postUrl.trim();

function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function checkActivity(activity: ActivityDraft, previous: ActivityDraft[]): [keyof ActivityDraft, string][] {
  const errors: [keyof ActivityDraft, string][] = [];
  if (!activity.name.trim()) errors.push(["name", "Nhập tên hoạt động."]);
  else if (previous.some((other) => isSameActivity(other, activity))) {
    errors.push(["name", "Hoạt động này đã có ở dòng trên."]);
  }
  if (!activity.heldOn) errors.push(["heldOn", "Chọn ngày tổ chức."]);
  else if (!isRealDate(activity.heldOn)) errors.push(["heldOn", "Ngày tổ chức không hợp lệ."]);
  const postError = activity.postUrl.trim() ? checkPostLink(activity.postUrl) : undefined;
  if (postError) errors.push(["postUrl", postError]);
  return errors;
}

const checkLink = ({ url }: EvidenceLink, previous: EvidenceLink[]) =>
  checkDriveLink(url, previous.map((other) => other.url));

/** Chỉ báo dữ liệu sai. Còn thiếu minh chứng không phải là lỗi, LCĐ lưu dần được. */
export function validateDeclaration(condition: Condition, draft: DeclarationDraft): FieldErrors {
  if (!getRequiredEvidence(condition, draft.participationMode)) return { participationMode: "Chọn hình thức." };
  // Phần đang ẩn thì không xét, vì LCĐ không nhìn thấy để sửa.
  if (!getDeclarationFields(condition, draft.participationMode)) return {};

  const { activities, links } = draft;
  const activityErrors = activities.flatMap((activity, index) =>
    isBlank(activity)
      ? []
      : checkActivity(activity, activities.slice(0, index)).map(([field, message]) => [
          `activities.${index}.${field}`,
          message,
        ]),
  );
  const linkErrors = links.flatMap((link, index) => {
    const message = checkLink(link, links.slice(0, index));
    return message ? [[`links.${index}`, message]] : [];
  });
  return Object.fromEntries([...activityErrors, ...linkErrors]);
}

/** Phần dùng được của bản đang nhập: bỏ dòng trống, dòng còn lỗi và phần hình thức đã chọn không cần. */
export function toEntry(condition: Condition, draft: DeclarationDraft): ConditionEntry {
  const { participationMode } = draft;
  const fields = getDeclarationFields(condition, participationMode);
  if (!fields) return { participationMode, activities: [], links: [] };

  const activities = draft.activities.flatMap((activity, index) => {
    const failed = checkActivity(activity, draft.activities.slice(0, index)).map(([field]) => field);
    if (failed.includes("name") || failed.includes("heldOn")) return [];
    const { id, name, heldOn, postUrl } = activity;
    const hasPost = postUrl.trim() !== "" && !failed.includes("postUrl");
    return [{ id, name: name.trim(), heldOn, ...(hasPost && { postUrl: postUrl.trim() }) }];
  });
  const links = draft.links
    .filter((link, index) => !checkLink(link, draft.links.slice(0, index)))
    .map(({ url, evidenceNames }) => ({
      url: url.trim(),
      evidenceNames: evidenceNames.filter((code) => fields.driveEvidence.includes(code)),
    }));
  return { participationMode, activities, links };
}

export const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
export const isText = (value: unknown): value is string => typeof value === "string";

function parseActivity(value: unknown): ActivityDraft | null {
  if (!isRecord(value)) return null;
  const { id, name, heldOn, postUrl } = value;
  return isText(id) && isText(name) && isText(heldOn) && isText(postUrl) ? { id, name, heldOn, postUrl } : null;
}

function parseLink(value: unknown): EvidenceLink | null {
  if (!isRecord(value)) return null;
  const { url, evidenceNames } = value;
  return isText(url) && Array.isArray(evidenceNames) && evidenceNames.every(isText) ? { evidenceNames, url } : null;
}

/** Đọc dữ liệu trình duyệt gửi lên; null là sai dạng, tức không đến từ form này. */
export function parseDeclaration(value: unknown): DeclarationSubmission | null {
  if (!isRecord(value) || !Array.isArray(value.activities) || !Array.isArray(value.links)) return null;
  const { participationMode, openedVersion } = value;
  if (!isText(openedVersion)) return null;
  if (participationMode !== undefined && !isText(participationMode)) return null;

  const activities = value.activities.map(parseActivity);
  const links = value.links.map(parseLink);
  if (activities.includes(null) || links.includes(null)) return null;
  return {
    ...(participationMode !== undefined && { participationMode }),
    activities: activities.filter((activity) => activity !== null),
    links: links.filter((link) => link !== null),
    openedVersion,
  };
}
