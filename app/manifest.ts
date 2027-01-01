import { MetadataRoute } from "next";

// С output: "export" метадата-роут собирается только как статика,
// иначе next build падает с "export const dynamic = \"force-static\" ... not configured".
export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "21·11 Brief",
    short_name: "21·11 Brief",
    description: "Техническое задание на разработку дизайн-проекта",
    start_url: "/",
    display: "standalone", // Убирает интерфейс браузера, делает приложение похожим на нативное
    background_color: "#EAECE3",
    theme_color: "#EAECE3",
    icons: [
      {
        src: "/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
