import { LanguageProvider } from "@/components/Language";
import type { Metadata } from "next";
import "@fontsource-variable/inter/wght.css";
import "./globals.css";
export const metadata: Metadata = {
  title: "SAFORA | Food safety management",
  description:
    "Explore bilingual digital food safety inspections, in-app alerts, and branch reports in the SAFORA university prototype.",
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
