import type { ReactNode } from "react";

import { formatDate } from "../activity-warnings";
import { getEvidenceLabel } from "../evidence-labels";
import { getItemLabel } from "../item-label";
import { getModeLabel } from "../participation-modes";
import type { Condition, ConditionEntry } from "../types";

/** Những gì Đoàn trường đã xem khi phản hồi, mở ra khi cần. */
export function SentEvidence({ condition, entry }: { condition: Condition; entry: ConditionEntry }) {
  const isEmpty = entry.links.length === 0 && entry.activities.length === 0;
  return (
    <details className="min-w-0 flex-1 text-sm">
      <summary className="w-fit cursor-pointer rounded-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
        Xem minh chứng đã gửi
        <span className="sr-only"> của {getItemLabel(condition)}</span>
      </summary>
      <div className="mt-3 space-y-2">
        {entry.participationMode && <p>Hình thức: {getModeLabel(entry.participationMode)}</p>}
        {isEmpty && <p>Không có link hay hoạt động nào.</p>}
        <ul className="list-disc space-y-1 pl-5">
          {entry.links.map(({ url, evidenceNames }) => (
            <li key={url}>
              <ExternalLink href={url}>{evidenceNames.map(getEvidenceLabel).join("; ") || url}</ExternalLink>
            </li>
          ))}
          {entry.activities.map(({ id, name, heldOn, postUrl }) => (
            <li key={id}>
              {name}, {formatDate(heldOn)}
              {postUrl && (
                <>
                  {" · "}
                  <ExternalLink href={postUrl}>
                    Bài đăng<span className="sr-only"> của {name}</span>
                  </ExternalLink>
                </>
              )}
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}

function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="wrap-anywhere text-primary underline">
      {children}
      <span className="sr-only"> (mở tab mới)</span>
    </a>
  );
}
