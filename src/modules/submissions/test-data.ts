import type { Condition } from "./types";

/** Điều kiện mẫu cho các file *.test.ts. */
export function createCondition(overrides: Partial<Condition> = {}): Condition {
  return {
    code: "TC1.ND2.1",
    kind: "condition",
    number: "2.1",
    title: "Điều kiện mẫu",
    maxPoints: 3,
    requiresDeclaration: true,
    requiredEvidence: ["completion_summary"],
    countsActivityOnce: true,
    status: "not_submitted",
    entry: { links: [], activities: [] },
    ...overrides,
  };
}
