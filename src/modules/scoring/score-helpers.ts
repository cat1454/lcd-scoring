import type { ScoreFailure } from "./score-types";
import type { ScoringParams } from "./types";
import { validateScoringParams } from "./validate-rules";

/**
 * Kiểm tra hợp lệ tham số cấu hình và đối chiếu đúng kiểu quy tắc chấm điểm mong đợi.
 */
export function validateTypedParams<T extends ScoringParams>(
  params: unknown,
  expectedType: T["type"],
): { ok: true; params: T } | ScoreFailure {
  const validation = validateScoringParams(params);
  if (!validation.valid) {
    const details = validation.errors
      .map((item) => (item.path ? `${item.path}: ${item.message}` : item.message))
      .join("; ");
    return { ok: false, error: `Tham số quy tắc không hợp lệ (${details})` };
  }
  if (validation.data.type !== expectedType) {
    return {
      ok: false,
      error: `Sai kiểu quy tắc chấm điểm: mong đợi ${expectedType}, nhận được ${validation.data.type}.`,
    };
  }
  return { ok: true, params: validation.data as T };
}
