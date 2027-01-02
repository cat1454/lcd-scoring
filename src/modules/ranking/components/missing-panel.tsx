import type { UnitMissingView } from "../view-types";

export function MissingPanel({ missing }: { missing: readonly UnitMissingView[] }) {
  const totalItems = missing.reduce((sum, unit) => sum + unit.items.length, 0);

  return (
    <section className="surface mb-6 border-l-4 border-l-warning px-5 py-4 text-sm">
      <h2 className="text-base font-semibold text-warning">Chưa công bố được</h2>
      <p className="mt-1 text-muted-foreground">
        Còn {missing.length} Liên chi đoàn thiếu điểm chính thức (tổng {totalItems} mục). Chấm đủ mọi điều kiện và mục
        thưởng đã nộp rồi mới công bố được.
      </p>
      <ul className="mt-4 space-y-2">
        {missing.map((unit) => (
          <li key={unit.unitId}>
            <details className="rounded-lg border bg-muted/40 px-4 py-2.5">
              <summary className="flex cursor-pointer items-center justify-between gap-3 font-medium">
                <span>{unit.unitName}</span>
                <span className="shrink-0 text-muted-foreground">Thiếu {unit.items.length} mục</span>
              </summary>
              <ul className="mt-2.5 space-y-1.5 border-t pt-2.5">
                {unit.items.map((item) => (
                  <li key={`${item.kind}-${item.code}`} className="flex gap-2">
                    <span className="shrink-0 font-mono text-xs text-muted-foreground">{item.code}</span>
                    <span>{item.title}</span>
                  </li>
                ))}
              </ul>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}
