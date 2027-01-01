/** Read-only check before Zustand parses/migrates the persisted envelope.
 * The caller keeps the original serialized string for recovery. */
export function assertStorageEnvelope(raw: string, maxVersion: number): void {
  const value: unknown = JSON.parse(raw, (key, item: unknown) => {
    if (key === "__proto__" || key === "constructor" || key === "prototype") {
      throw new Error("Недопустимая структура локального черновика");
    }
    return item;
  });
  const record = (item: unknown): item is Record<string, unknown> =>
    typeof item === "object" && item !== null && !Array.isArray(item);
  if (!record(value) || !Object.hasOwn(value, "state") || !record(value.state) ||
      !Object.keys(value.state).length || !Object.hasOwn(value, "version") ||
      typeof value.version !== "number" || !Number.isInteger(value.version) ||
      value.version < 0 || value.version > maxVersion) {
    throw new Error("Повреждённая или неподдерживаемая версия локального черновика");
  }
}
