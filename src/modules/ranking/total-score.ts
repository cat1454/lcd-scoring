import { BigNumber } from "@prisma/orm-postgres/runtime";

/** Điểm chính thức của một LCĐ. Mỗi điểm đã được cắt ở trần của mục đó khi chấm. */
export interface ScoreParts {
  criteria: readonly BigNumber[];
  bonuses: readonly BigNumber[];
  /** Số điểm bị trừ, ghi số không âm. */
  deductions: readonly BigNumber[];
  /** Trần điểm thưởng chung, lấy từ CriteriaSet.bonusCap. */
  bonusCap: BigNumber;
}

export interface TotalScore {
  criteriaScore: BigNumber;
  /** Đã cắt ở trần thưởng chung. */
  bonusScore: BigNumber;
  deductionScore: BigNumber;
  totalScore: BigNumber;
}

/**
 * Tổng = điểm bộ tiêu chí + điểm thưởng - điểm trừ.
 * Cộng bằng số thập phân: số thực của JavaScript làm lệch điểm lẻ, khiến xét đồng điểm sai
 * và CSDL từ chối lưu (ranking_result_total).
 */
export function computeTotalScore({ criteria, bonuses, deductions, bonusCap }: ScoreParts): TotalScore {
  assertNonNegative(bonusCap, "Trần điểm thưởng");
  const criteriaScore = sumScores(criteria, "Điểm bộ tiêu chí");
  const bonusScore = BigNumber.min(sumScores(bonuses, "Điểm thưởng"), bonusCap);
  const deductionScore = sumScores(deductions, "Điểm trừ");
  return { criteriaScore, bonusScore, deductionScore, totalScore: criteriaScore.plus(bonusScore).minus(deductionScore) };
}

function sumScores(scores: readonly BigNumber[], label: string): BigNumber {
  return scores.reduce((sum, score) => {
    assertNonNegative(score, label);
    return sum.plus(score);
  }, new BigNumber(0));
}

function assertNonNegative(value: BigNumber, label: string): void {
  if (!value.isFinite() || value.isLessThan(0)) throw new RangeError(`${label} phải là số không âm, nhận được ${value}.`);
}
