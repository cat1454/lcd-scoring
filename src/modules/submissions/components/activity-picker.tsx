import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

import { type ActivityUsage, formatDate } from "../activity-warnings";
import type { Activity } from "../types";

interface ActivityPickerProps {
  usages: ActivityUsage[];
  /** Hoạt động đã có trong điều kiện đang mở, không cho chọn lại. */
  attachedIds: string[];
  onPick: (activity: Activity) => void;
}

export function ActivityPicker({ usages, attachedIds, onPick }: ActivityPickerProps) {
  const selectId = useId();
  const [selectedId, setSelectedId] = useState("");
  // Một hoạt động gắn nhiều điều kiện vẫn chỉ hiện một dòng.
  const options = [...new Map(usages.map((usage) => [usage.activity.id, usage])).values()].filter(
    ({ activity }) => !attachedIds.includes(activity.id),
  );
  if (options.length === 0) return null;
  const selected = options.find(({ activity }) => activity.id === selectedId)?.activity;

  const pick = () => {
    if (!selected) return;
    onPick(selected);
    setSelectedId("");
  };

  return (
    <div className="flex min-w-0 flex-1 items-end gap-3">
      <Field className="min-w-0">
        <FieldLabel htmlFor={selectId}>Hoặc chọn hoạt động đã khai</FieldLabel>
        <NativeSelect
          id={selectId}
          value={selected ? selectedId : ""}
          onChange={(event) => setSelectedId(event.target.value)}
        >
          <NativeSelectOption value="">Chọn hoạt động…</NativeSelectOption>
          {options.map(({ activity, conditionNumber }) => (
            <NativeSelectOption key={activity.id} value={activity.id}>
              {activity.name} · {formatDate(activity.heldOn)} · điều kiện {conditionNumber}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
      <Button type="button" variant="outline" onClick={pick} disabled={!selected}>
        Gắn vào đây
      </Button>
    </div>
  );
}
