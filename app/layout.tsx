import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Onest, JetBrains_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/react";

// next/font fetches font assets at build time and serves them locally at runtime.
const onest = Onest({
  variable: "--font-onest",
  subsets: ["latin", "cyrillic"],
  display: "swap",
});

const jetBrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin", "cyrillic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Minimal Brief",
  description: "Создание технического задания и загрузка в PDF",
  applicationName: "Minimal Brief",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Minimal Brief",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  themeColor: "#EAECE3",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" className={`${onest.variable} ${jetBrainsMono.variable}`}>
      <body className="antialiased bg-background text-foreground font-sans">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
