import { LanguageProvider } from "@/components/Language";
import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter/wght.css";
import "./globals.css";
export const viewport: Viewport = { themeColor: "#041B18" };

export const metadata: Metadata = {
  title: "SAFORA | Food safety management",
  description:
    "Explore the bilingual SAFORA demo for restaurant inspections, inventory, equipment, and corrective actions across branches.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
