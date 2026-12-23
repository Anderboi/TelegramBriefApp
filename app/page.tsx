import { Suspense } from "react";
import BriefMain from "./components/brief-main";

export default function Home() {
  return (
    <main className="pt-10 md:pt-20 pb-[calc(112px_+_env(safe-area-inset-bottom,0px))] min-h-screen bg-background flex md:gap-4 flex-col justify-start m-auto items-center lg:w-[900px] px-4 md:px-6 md:rounded-2xl">
      <Suspense fallback={<div>Загрузка...</div>}>
        <BriefMain />
      </Suspense>
    </main>
  );
}
