export const MALFORMED_INPUT = "Dữ liệu gửi lên không đúng dạng. Tải lại trang rồi thử lại.";

export interface PublishCouncilPayload {
  unitIds: string[];
  reason: string;
}

export interface PublishPayload {
  openedVersion: string;
  council: PublishCouncilPayload | null;
}

export interface CouncilDraftErrors {
  selection?: string;
  reason?: string;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseCouncilPayload(value: unknown): PublishCouncilPayload | null | undefined {
  if (value === null) return null;
  if (!isPlainObject(value)) return undefined;
  const { unitIds, reason } = value;
  if (!Array.isArray(unitIds) || !unitIds.every((id) => typeof id === "string" && id.trim().length > 0)) {
    return undefined;
  }
  if (typeof reason !== "string") return undefined;
  return { unitIds: [...unitIds], reason };
}

/** Đọc dữ liệu trình duyệt gửi lên khi công bố; trả null nếu sai hình dạng và loại bỏ trường thừa. */
export function parsePublishInput(value: unknown): PublishPayload | null {
  if (!isPlainObject(value)) return null;
  const { openedVersion } = value;
  if (typeof openedVersion !== "string" || openedVersion.length === 0) return null;
  const council = parseCouncilPayload(value.council);
  if (council === undefined) return null;
  return { openedVersion, council };
}

export function validateCouncilDraft(
  seats: number,
  selectedUnitIds: readonly string[],
  reason: string,
): CouncilDraftErrors {
  const errors: CouncilDraftErrors = {};
  if (selectedUnitIds.length !== seats) {
    errors.selection = `Chọn đúng ${seats} Liên chi đoàn.`;
  }
  if (!reason.trim()) {
    errors.reason = "Nhập lý do của Hội đồng thi đua.";
  }
  return errors;
}
