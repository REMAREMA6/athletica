import type { Metadata } from "next";
import "./globals.css";
import { Header, PromoStrip } from "@/components/Header";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: { default: "Athletica — Football boots, jerseys, gloves & gear", template: "%s | Athletica" },
  description: "Football boots, jerseys, goalkeeper gloves, balls and gear from adidas, Nike, Puma and more.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Header />
        <PromoStrip />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
