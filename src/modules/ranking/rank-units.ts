import { BigNumber } from "@prisma/orm-postgres/runtime";

import type { TotalScore } from "./total-score";

/** Phần của AwardTitle cần để xếp loại. */
export interface AwardTitleRule {
  code: string;
  /** 1 là danh hiệu cao nhất. */
  position: number;
  /** null là không có mốc dưới. */
  minTotalScore: BigNumber | null;
  /** Số suất tối đa theo phần trăm số đơn vị đạt minTotalScore; null là không giới hạn. */
  quotaPercent: BigNumber | null;
  quotaRounding: "down" | null;
  tieBreakers: readonly ("criteria_score" | "council")[];
}

export interface UnitScore extends Pick<TotalScore, "criteriaScore" | "totalScore"> {
  unitId: string;
}

export interface UnitRanking {
  unitId: string;
  /** null khi còn chờ Hội đồng thi đua. */
  rank: number | null;
  /** null khi còn chờ Hội đồng thi đua. */
  titleCode: string | null;
}

/** Các đơn vị vẫn bằng nhau ở suất cuối: Hội đồng thi đua chọn đúng `seats` đơn vị trong `unitIds`. */
export interface CouncilCase {
  titleCode: string;
  seats: number;
  unitIds: string[];
}

export interface RankingOutcome {
  /** Từ hạng cao xuống thấp. */
  results: UnitRanking[];
  councilCase: CouncilCase | null;
}

interface SeatAllocation {
  winners: readonly UnitScore[];
  /** Còn tranh nhau openSeats suất. */
  contested: readonly UnitScore[];
  openSeats: number;
}

const PERCENT = 100;
const ROUNDING_MODES = { down: BigNumber.ROUND_FLOOR } as const;
const NO_SEATS: SeatAllocation = { winners: [], contested: [], openSeats: 0 };

/**
 * Xếp danh hiệu và hạng cho mọi đơn vị trong kỳ.
 * Bằng tổng điểm thì cùng hạng, hạng sau bỏ cách (1, 2, 2, 4); riêng ở suất cuối của danh hiệu
 * giới hạn số suất, đơn vị được suất xếp trên. Truyền `councilUnitIds` khi Hội đồng thi đua đã chọn
 * các đơn vị được suất trong nhóm đồng điểm chờ xét.
 */
export function rankUnits(
  units: readonly UnitScore[],
  awardTitles: readonly AwardTitleRule[],
  councilUnitIds?: readonly string[],
): RankingOutcome {
  const titles = [...awardTitles].sort((a, b) => a.position - b.position);
  assertSupported(titles);

  const limited = titles[0].quotaPercent === null ? null : titles[0];
  const unlimited = limited ? titles.slice(1) : titles;
  const allocation = resolveCouncil(limited ? allocateSeats(units, limited) : NO_SEATS, councilUnitIds);
  const { winners, contested, openSeats } = allocation;

  const titleOf = (unit: UnitScore): string | null => {
    if (contested.includes(unit)) return null;
    if (limited && winners.includes(unit)) return limited.code;
    return unlimited.find((title) => reaches(unit, title))!.code; // danh hiệu cuối không có mốc nên luôn tìm thấy
  };
  const standing = (unit: UnitScore) => (winners.includes(unit) ? 0 : contested.includes(unit) ? 1 : 2);
  const results = [...units]
    .sort((a, b) => b.totalScore.comparedTo(a.totalScore)! || standing(a) - standing(b))
    .map((unit) => ({ unitId: unit.unitId, rank: rankOf(unit, units, allocation), titleCode: titleOf(unit) }));

  const councilCase = limited && contested.length > 0
    ? { titleCode: limited.code, seats: openSeats, unitIds: contested.map(({ unitId }) => unitId) }
    : null;
  return { results, councilCase };
}

function assertSupported(titles: readonly AwardTitleRule[]): void {
  const last = titles.at(-1);
  if (!last || last.minTotalScore !== null || last.quotaPercent !== null) {
    throw new RangeError("Cấu hình xếp loại phải có danh hiệu cuối cùng không có mốc điểm và không giới hạn số suất.");
  }
  if (titles.slice(1).some(({ quotaPercent }) => quotaPercent !== null)) {
    throw new RangeError("Cấu hình xếp loại chỉ cho phép giới hạn số suất ở danh hiệu cao nhất.");
  }
}

function reaches({ totalScore }: UnitScore, { minTotalScore }: AwardTitleRule): boolean {
  return minTotalScore === null || totalScore.isGreaterThanOrEqualTo(minTotalScore);
}

/** Chia suất theo tổng điểm, rồi theo tieBreakers; hết cách xét mà vẫn bằng thì để Hội đồng quyết định. */
function allocateSeats(units: readonly UnitScore[], title: AwardTitleRule): SeatAllocation {
  const eligible = units.filter((unit) => reaches(unit, title));
  const seats = countSeats(eligible.length, title);
  const byTotal = splitAtLastSeat(eligible, seats, (unit) => unit.totalScore);
  const [firstTieBreaker] = title.tieBreakers;
  if (byTotal.contested.length === 0 || firstTieBreaker !== "criteria_score") return byTotal;

  const byCriteria = splitAtLastSeat(byTotal.contested, byTotal.openSeats, (unit) => unit.criteriaScore);
  return { ...byCriteria, winners: [...byTotal.winners, ...byCriteria.winners] };
}

function countSeats(eligibleCount: number, { quotaPercent, quotaRounding }: AwardTitleRule): number {
  if (quotaPercent === null || quotaRounding === null) throw new RangeError("Danh hiệu giới hạn số suất phải có tỷ lệ và cách làm tròn.");
  return quotaPercent.times(eligibleCount).dividedBy(PERCENT).integerValue(ROUNDING_MODES[quotaRounding]).toNumber();
}

/** Lấy đủ số suất theo điểm từ cao xuống; các đơn vị bằng điểm nhau mà không đủ suất thì đưa vào contested. */
function splitAtLastSeat(units: readonly UnitScore[], seats: number, scoreOf: (unit: UnitScore) => BigNumber): SeatAllocation {
  if (seats === 0) return NO_SEATS;
  const sorted = [...units].sort((a, b) => scoreOf(b).comparedTo(scoreOf(a))!);
  const lastSeatScore = scoreOf(sorted[seats - 1]);
  const above = sorted.filter((unit) => scoreOf(unit).isGreaterThan(lastSeatScore));
  const tied = sorted.filter((unit) => scoreOf(unit).isEqualTo(lastSeatScore));
  const openSeats = seats - above.length;
  return tied.length === openSeats
    ? { winners: [...above, ...tied], contested: [], openSeats: 0 }
    : { winners: above, contested: tied, openSeats };
}

function resolveCouncil(allocation: SeatAllocation, councilUnitIds?: readonly string[]): SeatAllocation {
  if (councilUnitIds === undefined) return allocation;
  if (allocation.contested.length === 0) {
    throw new RangeError("Không có nhóm đồng điểm chờ Hội đồng thi đua quyết định.");
  }
  if (new Set(councilUnitIds).size !== councilUnitIds.length) {
    throw new RangeError("Danh sách Hội đồng thi đua chọn không được trùng Liên chi đoàn.");
  }
  if (councilUnitIds.length !== allocation.openSeats) {
    throw new RangeError(`Hội đồng thi đua phải chọn đúng ${allocation.openSeats} Liên chi đoàn.`);
  }
  const contestedById = new Map(allocation.contested.map((unit) => [unit.unitId, unit]));
  const chosen = councilUnitIds.map((unitId) => {
    const unit = contestedById.get(unitId);
    if (!unit) throw new RangeError("Liên chi đoàn Hội đồng thi đua chọn không thuộc nhóm đồng điểm.");
    return unit;
  });
  return { winners: [...allocation.winners, ...chosen], contested: [], openSeats: 0 };
}

function rankOf(unit: UnitScore, units: readonly UnitScore[], { winners, contested, openSeats }: SeatAllocation): number | null {
  if (contested.includes(unit)) return null;
  const firstRank = units.filter(({ totalScore }) => totalScore.isGreaterThan(unit.totalScore)).length + 1;
  if (winners.includes(unit)) return firstRank;

  // Không được suất thì xếp sau mọi suất thuộc về đơn vị bằng tổng điểm với mình, kể cả suất Hội đồng chưa chọn.
  const isTied = (other: UnitScore) => other.totalScore.isEqualTo(unit.totalScore);
  return firstRank + winners.filter(isTied).length + (contested.some(isTied) ? openSeats : 0);
}
