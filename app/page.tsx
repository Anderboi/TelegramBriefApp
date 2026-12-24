import { Suspense } from "react";
import BriefMain from "./components/brief-main";

export default function Home() {
  return (
    <main className="mx-auto min-h-dvh w-full max-w-[960px] xl:max-w-[1280px] bg-background px-4 pt-4 pb-[calc(112px_+_env(safe-area-inset-bottom,0px))] sm:px-6 sm:pt-6 lg:px-8 lg:pt-8">
      <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Загрузка…</p>}>
        <BriefMain />
      </Suspense>
    </main>
  );
}
