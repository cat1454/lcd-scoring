import { units } from "@/config/units";

import type { RankingUnit } from "./board-state";

export function getLcdUnits(): RankingUnit[] {
  return units.filter(({ kind }) => kind === "lcd").map(({ id, name }) => ({ id, name }));
}
