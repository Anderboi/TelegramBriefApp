/** A numeric input can be invalid before confirmation, but persisted numbers
 * must always be finite: JSON.stringify turns Infinity/NaN into null. */
export function readEquipmentNumber(raw: string): number | undefined {
  const value = raw.trim();
  if (!value || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value)) return undefined;
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}

export type EquipmentFeedbackField = 'name' | 'quantity' | 'price' | 'url';
type EditorInput = {
  id: string; roomId: string; name: string; category: string; quantity: number;
  manufacturer: string; url: string; price: number | ''; description: string;
};

/** Use the same candidate for feedback and for committing the editor. */
export function equipmentEditorCandidate(editing: EditorInput) {
  return {
    id: editing.id, room_id: editing.roomId, name: editing.name.trim(),
    category: editing.category, quantity: editing.quantity,
    manufacturer: editing.manufacturer.trim(), url: editing.url.trim(),
    price: editing.price === '' ? undefined : editing.price,
    description: editing.description.trim(),
  };
}

const order: EquipmentFeedbackField[] = ['name', 'quantity', 'price', 'url'];
const messages: Record<EquipmentFeedbackField, string> = {
  name: 'Укажите название предмета.',
  quantity: 'Укажите корректное количество больше нуля.',
  price: 'Укажите стоимость от нуля или оставьте поле пустым.',
  url: 'Укажите корректный URL или оставьте поле пустым.',
};

/** Map domain-schema issues onto accessible controls. Unmapped issues still block saving. */
export function equipmentEditorFeedback(
  name: string,
  issues: readonly { path: readonly (string | number)[] }[],
  inputErrors: Partial<Record<'quantity' | 'price', string>> = {},
) {
  const fields: Partial<Record<EquipmentFeedbackField, string>> = {};
  let general: string | undefined;
  if (!name.trim()) fields.name = messages.name;
  for (const issue of issues) {
    const field = order.find(key => key === issue.path[0]);
    if (field) fields[field] = messages[field];
    else general = 'Не удалось проверить данные предмета. Проверьте карточку или отмените изменения.';
  }
  for (const field of ['quantity', 'price'] as const) {
    if (inputErrors[field]) fields[field] = inputErrors[field];
  }
  return { fields, first: order.find(field => Boolean(fields[field])), general };
}
