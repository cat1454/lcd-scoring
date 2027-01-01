import { useLayoutEffect, useState } from "react";

import { getDeclarationVersions } from "../declaration-version";
import { keepOpenedScores, mergeScores, type ScoreDraft, type ScoreSubmission } from "../self-scoring";
import type { Condition } from "../types";

interface OpenedDossier {
  /** Gửi kèm khi gửi hồ sơ, để máy chủ biết người khác có đổi gì từ lúc đó. */
  opened: Pick<ScoreSubmission, "openedScores" | "openedDeclarations">;
  /** Gọi trước mỗi thao tác làm màn tải lại. */
  keepDeclarations: () => void;
  /** Ô điểm vừa lưu xong: từ nay so với điểm màn vừa tải. */
  forgetScores: () => void;
  /** Đã gửi xong, hoặc đã báo cho người dùng mọi chỗ đổi. */
  forgetAll: () => void;
}

/**
 * Nhớ điểm và phần kê khai người dùng đã thấy, qua cả những lần màn tự tải lại. Ô đang sửa không hiện điểm người khác
 * vừa lưu, và màn này không hiện link minh chứng, nên lấy bản vừa tải làm bản đã thấy thì lần gửi sẽ không báo.
 */
export function useOpenedDossier(items: Condition[], edits: ScoreDraft): OpenedDossier {
  /** Điểm đang lưu lúc bắt đầu sửa từng ô. */
  const [scores, setScores] = useState<ScoreDraft>({});
  const [declarations, setDeclarations] = useState<Record<string, string>>();

  const keptScores = keepOpenedScores(items, edits, scores);
  if (keptScores !== scores) setScores(keptScores);
  const openedDeclarations = declarations ?? getDeclarationVersions(items);

  // Rời màn là để xem hoặc sửa phần kê khai, nên khi quay lại thì so với bản vừa tải.
  useLayoutEffect(() => () => setDeclarations(undefined), []);

  return {
    opened: { openedScores: { ...mergeScores(items), ...keptScores }, openedDeclarations },
    keepDeclarations: () => setDeclarations(openedDeclarations),
    forgetScores: () => setScores({}),
    forgetAll: () => {
      setScores({});
      setDeclarations(undefined);
    },
  };
}
