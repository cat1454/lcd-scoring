import type { Condition } from "./types";

type LabelInput = Pick<Condition, "kind" | "number">;

/** Tên gọi ngắn trong câu, ví dụ "điều kiện 3.1" hoặc "mục thưởng 2". */
export function getItemLabel({ kind, number }: LabelInput): string {
  return `${kind === "bonus" ? "mục thưởng" : "điều kiện"} ${number}`;
}

/** Như trên nhưng đứng đầu câu. */
export function getItemHeading(item: LabelInput): string {
  const label = getItemLabel(item);
  return label.charAt(0).toUpperCase() + label.slice(1);
}
