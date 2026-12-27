import type { ConfirmedBriefState } from './brief-review-data';
import type { PdfAdvice } from './brief-pdf-content';
import { getBriefRecommendations } from './recommendations';
import { roomRecommendations } from './recommendations/room';
import { engineeringRecommendations } from './engineering-recommendations';
import { getBriefContext } from './brief-context';

/** Reuse the existing local recommendation providers; never mix advice into answers. */
export function confirmedPdfAdvice(state: ConfirmedBriefState): PdfAdvice[] {
  const snapshot = { ...state, drafts: {}, editorDraft: null };
  const result: PdfAdvice[] = [];
  for (let step = 1; step <= 6; step++) {
    const tips = getBriefRecommendations(snapshot, step);
    if (tips.length) result.push(...tips.map(tip => ({ ...tip, step })));
    else {
      const context = getBriefContext(snapshot, step);
      if (context) result.push({ step, id: `context.${step}`, title: context.question, explanation: context.explanation });
    }
  }
  const rooms = (state.premisesData?.rooms ?? []).filter(room => room.name.trim());
  const groups = state.equipmentData?.rooms ?? [];
  const label = (room: typeof rooms[number]) => `${room.order}. ${room.name.trim()}`;
  const activeGroups = rooms.map(room => {
    const matches = groups.filter(group => group.room_id === room.roomId);
    const details = matches.find(group => group.details !== undefined)?.details;
    const equipment = matches.flatMap(group => group.equipment);
    const ids = new Set(equipment.map(item => item.id));
    equipment.push(...(room.equipment ?? []).filter(item => !ids.has(item.id)));
    result.push(...roomRecommendations({ name: room.name, details, equipment, residents: state.residentsData, roomNames: rooms.map(r => r.name) }).map(tip => ({ ...tip, step: 7, scopes: [label(room)] })));
    return { room_id: room.roomId, details, equipment };
  });
  const tips = engineeringRecommendations({ objectType: state.commonData?.objectType, condition: state.commonData?.condition, habits: state.residentsData?.habits, rooms, equipmentRooms: activeGroups }, state.engineeringData?.needs);
  for (const tip of tips) result.push({ step: 8, id: tip.id, title: tip.title, explanation: tip.explanation, scopes: tip.rooms.flatMap(ref => { const room = rooms.find(r => r.roomId === ref.roomId); return room ? [label(room)] : []; }) });
  return result;
}
