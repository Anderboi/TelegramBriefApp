import withPWAInit from "@ducanh2912/next-pwa";
import type { NextConfig } from "next";

const withPWA = withPWAInit({
  dest: "public",
  disable: process.env.NODE_ENV === "development", // Отключаем PWA в dev-режиме, чтобы не мешал HMR
  register: true,
  cacheStartUrl: true,
  // Важно для офлайна: при dynamicStartUrl: true "/" НЕ попадает в precache,
  // и после первого визита в кэше не остаётся ни одного HTML-документа.
  // false — прекешируем стартовый URL вместе с чанками.
  dynamicStartUrl: false,
  fallbacks: {
    document: "/~offline", // app/~offline/page.tsx
  },
  workboxOptions: {
    skipWaiting: true,
    clientsClaim: true,
    // Без этого офлайн-запрос документа "/?step=5" не совпадёт с precached "/"
    // (Workbox по умолчанию игнорирует только utm_*/fbclid) и уедет в фолбэк.
    // С [/.*/] query-строка отбрасывается при поиске в precache, и приложение
    // грузится из кэша, а шаг восстанавливается из window.location.search.
    ignoreURLParametersMatching: [/.*/],
  },
});

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
};

export default withPWA(nextConfig);
