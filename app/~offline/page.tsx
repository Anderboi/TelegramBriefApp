export const metadata = {
  title: "Нет подключения",
};

// Статичная страница-заглушка. Никаких сетевых запросов: её отдаёт
// Service Worker (fallbacks.document) когда нет ни сети, ни кэша на запрошенный URL.
// Данные формы при этом не теряются — они лежат в localStorage.
export default function OfflinePage() {
  return (
    <main className="pt-10 md:pt-20 pb-24 md:pb-28 min-h-screen bg-background flex flex-col justify-start items-center m-auto px-4 md:px-6 max-w-md text-center">
      <h1 className="mb-4 text-2xl font-medium tracking-tight text-foreground">
        Нет подключения
      </h1>
      <p className="text-sm text-muted-foreground text-balance">
        Приложение работает офлайн, но эта страница ещё не сохранена на
        устройстве. Откройте приложение онлайн хотя бы один раз — после этого
        заполнение ТЗ будет доступно без интернета.
      </p>
      <p className="mt-6 text-sm text-muted-foreground text-balance">
        Ранее успешно сохранённые ответы остаются на устройстве. Восстановите подключение и обновите страницу, чтобы продолжить.
      </p>
    </main>
  );
}
