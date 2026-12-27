import { z } from "zod";
import { engineeringNeedKeys } from "./engineering-options.ts";
import { roomAreaError } from "./room-details.ts";
import { finishPriorityKeys } from "./finish-options.ts";
import { changeDecisions, partitionStates, occupancyStates } from "./planning-options.ts";

export { CommonDataSchema, type CommonFormValues } from "./brief-object.ts";

// ? Типы помещений
export const RoomTypeEnum = z.enum(["living", "utility", "wet", "technical"]);
export type RoomType = z.infer<typeof RoomTypeEnum>;

// ? Оборудование
export const EquipmentSchema = z.object({
  id: z.string(),
  name: z.string(),
  url: z.string().url("Введите корректный URL").optional().or(z.literal("")),
  price: z
    .number()
    .finite("Укажите конечную стоимость")
    .nonnegative("Стоимость не может быть отрицательной")
    .optional(),
  manufacturer: z.string().optional(),
  description: z.string().optional(),
  quantity: z
    .number()
    .finite("Укажите конечное количество")
    .positive("Количество должно быть больше нуля")
    .optional(),
  room_id: z.string(), // Изменено с .uuid() на просто .string()
  category: z.string().optional(),
  isCustom: z.boolean().optional(),
});
export type Equipment = z.infer<typeof EquipmentSchema>;

// ? Помещение
export const PremiseSchema = z.object({
  roomId: z.string().uuid(),
  name: z.string().min(1, "Необходимо указать название"),
  order: z.coerce.number(),
  area: z.coerce.number().optional(),
  type: RoomTypeEnum.optional(),
  equipment: z.array(EquipmentSchema).optional(),
});

export type Premise = z.infer<typeof PremiseSchema>;

export const PremisesSchema = z.object({
  rooms: z
    .array(PremiseSchema)
    .min(1, "Добавьте хотя бы одно помещение")
    .refine(
      (rooms) =>
        new Set(rooms.map((room) => room.roomId)).size === rooms.length,
      {
        message: "Обнаружены повторяющиеся идентификаторы помещений",
      },
    ),
});

export type PremisesFormValues = z.infer<typeof PremisesSchema>;

// Raw drafts preserve unfinished area text; confirmed data validates it.
export const RoomDetailsDraftSchema = z.object({
  area: z.string().optional(),
  areaRange: z.object({ min: z.string(), max: z.string() }).strict().optional(),
  scenarios: z.array(z.string()).optional(),
  storage: z.array(z.string()).optional(),
  notes: z.string().optional(),
  existing: z.string().optional(),
}).strict();
const RoomDetailsSchema = RoomDetailsDraftSchema.superRefine((value, ctx) => {
  const message = roomAreaError(value);
  if (message) ctx.addIssue({code: "custom", path: [value.areaRange !== undefined ? "areaRange" : "area"], message});
});

// Схема для блока наполнения помещений
export const EquipmentBlockSchema = z.object({
  rooms: z.array(
    z.object({
      room_id: z.string(),
      room_name: z.string(),
      equipment: z.array(EquipmentSchema),
      details: RoomDetailsSchema.optional(),
    }),
  ),
});
export type EquipmentBlockFormValues = z.infer<typeof EquipmentBlockSchema>;

//? Справочник оборудования по типам помещений
export const equipmentTemplates = {
  kitchen: [
    { name: "Холодильник", category: "Бытовая техника" },
    { name: "Варочная поверхность", category: "Бытовая техника" },
    { name: "Духовка", category: "Бытовая техника" },
    { name: "Посудомоечная машина", category: "Бытовая техника" },
    { name: "Вытяжка", category: "Бытовая техника" },
    { name: "СВЧ", category: "Бытовая техника" },
    { name: "Измельчитель", category: "Бытовая техника" },
    { name: "Раковина", category: "Сантехника" },
    { name: "Фильтр воды", category: "Сантехника" },
  ],
  bathroom: [
    { name: "Раковина", category: "Сантехника" },
    { name: "Унитаз", category: "Сантехника" },
    { name: "Гигиенический душ", category: "Сантехника" },
    { name: "Биде", category: "Сантехника" },
    { name: "Ванна", category: "Сантехника" },
    { name: "Душ", category: "Сантехника" },
    { name: "Полотенцесушитель", category: "Сантехника" },
    { name: "Стиральная машина", category: "Бытовая техника" },
    { name: "Сушильная машина", category: "Бытовая техника" },
    { name: "Бойлер", category: "Бытовая техника" },
  ],
  living: [
    { name: "Телевизор", category: "Электроника" },
    { name: "Диван", category: "Мебель" },
    { name: "Кресло", category: "Мебель" },
    { name: "Обеденный стол", category: "Мебель" },
    { name: "Журнальный стол", category: "Мебель" },
  ],
  bedroom: [
    { name: "Кровать", category: "Мебель" },
    { name: "Прикроватная тумба", category: "Мебель" },
    { name: "Шкаф", category: "Мебель" },
    { name: "Телевизор", category: "Электроника" },
  ],
  default: [
    { name: "Шкаф", category: "Мебель" },
    { name: "Комод", category: "Мебель" },
    { name: "Стиральная машина", category: "Бытовая техника" },
    { name: "Сушильная машина", category: "Бытовая техника" },
  ],
};

//? Тип для кэша
type EquipmentSuggestionsCache = Map<
  string,
  (typeof equipmentTemplates)[keyof typeof equipmentTemplates]
>;

//? Интерфейс для расширения функции
interface GetMemoizedEquipmentSuggestions {
  (
    roomName: string,
    roomType?: RoomType,
  ): (typeof equipmentTemplates)[keyof typeof equipmentTemplates];
  cache: EquipmentSuggestionsCache;
}

//? Функция для получения предложений оборудования
export const getEquipmentSuggestions = (
  roomName: string,
  roomType?: RoomType,
) => {
  const name = roomName.toLowerCase();

  //? Проверка по типу помещения (приоритет)
  if (roomType === "wet") {
    // Различаем кухню и санузел по названию
    if (name.includes("кухн")) return equipmentTemplates.kitchen;
    return equipmentTemplates.bathroom;
  }
  if (roomType === "living") {
    if (name.includes("спальн")) return equipmentTemplates.bedroom;
    return equipmentTemplates.living;
  }
  if (roomType === "utility") return equipmentTemplates.default;
  if (roomType === "technical") return equipmentTemplates.default;

  // Проверка по названию помещения (если тип не указан)
  if (name.includes("кухн")) return equipmentTemplates.kitchen;
  if (
    name.includes("ванн") ||
    name.includes("санузел") ||
    name.includes("с/у") ||
    name.includes("сан")
  )
    return equipmentTemplates.bathroom;
  if (
    name.includes("гостин") ||
    name.includes("зал") ||
    name.includes("кабинет")
  )
    return equipmentTemplates.living;
  if (name.includes("спальн") || name.includes("детск"))
    return equipmentTemplates.bedroom;
  return equipmentTemplates.default;
};

//? Мемоизированная версия функции для получения предложений оборудования
export const getMemoizedEquipmentSuggestions: GetMemoizedEquipmentSuggestions =
  (
    roomName: string,
    roomType?: RoomType,
  ): (typeof equipmentTemplates)[keyof typeof equipmentTemplates] => {
    // Создаем уникальный ключ для кэширования
    const cacheKey = `${roomName}_${roomType || "undefined"}`;

    // Простой кэш в памяти
    if (!getMemoizedEquipmentSuggestions.cache) {
      getMemoizedEquipmentSuggestions.cache =
        new Map() as EquipmentSuggestionsCache;
    }

    const cachedResult = getMemoizedEquipmentSuggestions.cache.get(cacheKey);
    if (cachedResult) {
      return cachedResult;
    }

    const result = getEquipmentSuggestions(roomName, roomType);
    getMemoizedEquipmentSuggestions.cache.set(cacheKey, result);

    return result;
  };

// Инициализируем кэш
getMemoizedEquipmentSuggestions.cache = new Map() as EquipmentSuggestionsCache;

// Сброс кэша при необходимости
export const clearEquipmentSuggestionsCache = () => {
  if (getMemoizedEquipmentSuggestions.cache) {
    getMemoizedEquipmentSuggestions.cache.clear();
  }
};

// ? Резиденты
export { ResidentsSchema, type ResidentsFormValues } from "./brief-lifestyle.ts";

// ? Монтаж
export const FinishPreferencesSchema = z.object({
  priorities: z.array(z.enum(finishPriorityKeys)).optional(),
  notes: z.string().optional(),
}).strict();

export const ConstructionInfoSchema = z.object({
  preferences: FinishPreferencesSchema.optional(),
  floor: z.array(
    z
      .object({
        type: z.string(),
        material: z.string(),
        rooms: z.array(z.string()),
      })
      .optional(),
  ),
  ceiling: z.array(
    z
      .object({
        type: z.string(),
        material: z.string(),
        rooms: z.array(z.string()),
      })
      .optional(),
  ),
  walls: z.array(
    z
      .object({
        type: z.string(),
        material: z.string(),
        rooms: z.array(z.string()),
      })
      .optional(),
  ),
});
export type ConstructionFormValues = z.infer<typeof ConstructionInfoSchema>;

// ? Демонтаж
export const DemolitionSchema = z.object({
  changeDecisions: z.object({
    planChange: z.enum(changeDecisions).optional(),
    entranceDoorChange: z.enum(changeDecisions).optional(),
    windowsChange: z.enum(changeDecisions).optional(),
    furnitureDemolition: z.enum(changeDecisions).optional(),
    isOther: z.enum(changeDecisions).optional(),
    preparationChange: z.enum(changeDecisions).optional(),
    existingFinishChange: z.enum(changeDecisions).optional(),
    internalDoorsChange: z.enum(changeDecisions).optional(),
  }).strict().optional(),
  partitionState: z.enum(partitionStates).optional(),
  preparationChangeInfo: z.string().optional(),
  existingFinishChangeInfo: z.string().optional(),
  internalDoorsChangeInfo: z.string().optional(),
  occupancyDuringRepair: z.enum(occupancyStates).optional(),
  preserveNotes: z.string().optional(),
  conditionNotes: z.string().optional(),
  projectId: z.string().optional(),
  planChange: z.boolean().optional(),
  planChangeInfo: z.string().optional(),
  entranceDoorChange: z.boolean().optional(),
  enteranceDoorType: z.string().optional(),
  windowsChange: z.boolean().optional(),
  windowsType: z.string().optional(),
  furnitureDemolition: z.boolean().optional(),
  furnitureToDemolish: z.string().optional(),
  isOther: z.boolean().optional(),
  other: z.string().optional(),
});
export type DemolitionType = z.infer<typeof DemolitionSchema>;

// ? Инженерные Системы
export const EngineeringNeedsSchema = z.object({
  selected: z.array(z.enum(engineeringNeedKeys)).optional(),
  notes: z.string().optional(),
}).strict();

export const EngineeringSystemsSchema = z.object({
  needs: EngineeringNeedsSchema.optional(),
  heatingSystem: z
    .array(
      z.object({
        id: z.coerce.number(),
        system: z.string(),
        rooms: z.array(z.string()),
      }),
    )
    .optional(),
  warmFloorRooms: z
    .array(
      z.object({
        id: z.coerce.number(),
        system: z.string(),
        rooms: z.array(z.string()),
      }),
    )
    .optional(),
  conditioningSystem: z
    .array(
      z.object({
        id: z.coerce.number(),
        system: z.string(),
        rooms: z.array(z.string()),
      }),
    )
    .optional(),
  purificationSystem: z
    .array(
      z.object({
        id: z.coerce.number(),
        system: z.string(),
        rooms: z.array(z.string()),
      }),
    )
    .optional(),
  electricSystem: z
    .array(
      z.object({
        id: z.coerce.number(),
        system: z.string(),
        rooms: z.array(z.string()),
      }),
    )
    .optional(),
});
export type EngineeringSystemsType = z.infer<typeof EngineeringSystemsSchema>;

export type SystemType =
  | "heating"
  | "conditioning"
  | "purification"
  | "electric";

export type SystemRecord = {
  project_id: string;
  system: string;
  type: SystemType;
  rooms: string[];
};
