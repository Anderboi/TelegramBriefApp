"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { RoomDetails } from "@/lib/room-details";
import { ROOM_EQUIPMENT_VISIBLE_LIMIT, suggestRoomEquipment, type RoomEquipmentSuggestion } from "@/lib/room-equipment-suggestions";

interface Props {
  roomName: string;
  details?: RoomDetails;
  items: readonly { name: string }[];
  onAdd: (name: string, category: string) => void;
}

export default function RoomEquipmentSuggestions({ roomName, details, items, onAdd }: Props) {
  const suggestions = suggestRoomEquipment(roomName, details, items);
  const visible = suggestions.slice(0, ROOM_EQUIPMENT_VISIBLE_LIMIT);
  const more = suggestions.slice(ROOM_EQUIPMENT_VISIBLE_LIMIT);
  const renderItems = (choices: readonly RoomEquipmentSuggestion[]) => (
    <div className="flex flex-wrap gap-1.5">
      {choices.map(item => (
        <Button key={item.name} type="button" variant="outline" size="sm"
          className="min-h-11 h-auto max-w-full whitespace-normal rounded-md bg-background text-left text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
          onClick={() => onAdd(item.name, item.category)}>
          <Plus className="size-3.5 shrink-0" aria-hidden="true" />
          {item.name}
        </Button>
      ))}
    </div>
  );

  return <div className="space-y-2">
    <p className="text-xs text-muted-foreground">Предложения для помещения</p>
    {suggestions.length ? <>
      {renderItems(visible)}
      {more.length > 0 && <details className="space-y-2">
        <summary className="min-h-11 cursor-pointer rounded-md py-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground">Ещё варианты ({more.length})</summary>
        {renderItems(more)}
      </details>}
    </> : <p className="text-sm text-muted-foreground">Все предложенные предметы уже добавлены. При необходимости добавьте свой предмет.</p>}
  </div>;
}
