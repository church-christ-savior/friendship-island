import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Unbounded, Nunito } from "next/font/google";
import "./globals.css";
import SnowLayer from "@/components/SnowLayer";

const display = Unbounded({ subsets: ["cyrillic", "latin"], variable: "--f-display", weight: ["600", "800"] });
const body = Nunito({ subsets: ["cyrillic", "latin"], variable: "--f-body" });

export const metadata: Metadata = {
  title: "Острів дружби — Різдвяна зустріч для дітей і підлітків",
  description: "Одноденна різдвяна зустріч: кулінарія, спорт, біблійний урок, вистава та квізи.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="uk" className={`${display.variable} ${body.variable}`}>
      <body>
        {children}
        <SnowLayer />
      </body>
    </html>
  );
}