import type { CouncilDecisionRecordView } from "../view-types";

export function CouncilDecisionNotice({ decisions }: { decisions: readonly CouncilDecisionRecordView[] }) {
  if (decisions.length === 0) return null;

  return (
    <section className="surface mb-6 px-5 py-4 text-sm">
      <h2 className="font-semibold">Quyết định của Hội đồng thi đua</h2>
      <ul className="mt-2 space-y-2">
        {decisions.map((decision, index) => (
          <li key={`${index}-${decision.unitNames.join(",")}`} className="space-y-0.5">
            <p className="text-muted-foreground">{decision.unitNames.join(", ")}</p>
            <p className="whitespace-pre-line">{decision.reason}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
