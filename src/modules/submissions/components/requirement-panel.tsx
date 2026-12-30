import { useId } from "react";

import type { Condition } from "../types";

/** Yêu cầu của điều kiện, chữ nguyên văn trong bộ tiêu chí. */
export function RequirementPanel({ condition }: { condition: Condition }) {
  const titleId = useId();
  const parts = [
    { label: "Yêu cầu", text: condition.resultRequirement },
    { label: "Minh chứng cần có", text: condition.evidenceRequirement },
    { label: "Thang chấm", text: condition.scoringRuleText },
  ].filter(({ text }) => text);

  return (
    <section aria-labelledby={titleId} className="rounded-xl border bg-muted px-6 py-5">
      <p className="w-fit rounded-full bg-primary-soft px-2.5 py-0.5 text-[0.8125rem] font-semibold text-primary">
        {condition.maxPoints} điểm
      </p>
      <h2 id={titleId} className="mt-3 font-bold">
        {condition.title}
      </h2>
      <dl className="mt-5 space-y-5 text-sm">
        {parts.map(({ label, text }) => (
          <div key={label}>
            <dt className="font-semibold text-muted-foreground">{label}</dt>
            <dd className="mt-1 whitespace-pre-line">{text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
