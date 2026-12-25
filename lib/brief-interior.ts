import { z } from "zod";
import { atmosphere, direction, materials, palettes, styles } from "./interior-options.ts";
function keys<T extends Record<string,string>>(obj:T) {
  return Object.keys(obj) as [Extract<keyof T,string>, ...Extract<keyof T,string>[]];
}
export const InteriorSchema = z.object({
  // Legacy answer only, no new input. UI guidance is a separate device preference.
  direction: z.enum(keys(direction)).optional(),
  atmosphere: z.array(z.enum(keys(atmosphere))).optional(),
  palettes: z.array(z.enum(keys(palettes))).optional(),
  materials: z.array(z.enum(keys(materials))).optional(),
  // Retain previously saved v4 selections on import; no new style selection UI.
  styles: z.array(z.enum(keys(styles))).optional(),
  likes: z.string().optional(),
  dislikes: z.string().optional(),
  references: z.string().optional(),
}).strict();
export type InteriorFormValues = z.infer<typeof InteriorSchema>;
