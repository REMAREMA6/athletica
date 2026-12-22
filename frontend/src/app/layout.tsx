import type { Metadata } from "next";
import "./globals.css";
import { Header, PromoStrip } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { loadStore } from "@/lib/store";
import { categories } from "@/lib/data";

export const metadata: Metadata = {
  title: { default: "Athletica — Football boots, jerseys, gloves & gear", template: "%s | Athletica" },
  description: "Football boots, jerseys, goalkeeper gloves, balls and gear from adidas, Nike, Puma and more.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { announcement } = await loadStore();
  return (
    <html lang="en">
      <body>
        <Header categories={categories().map(({ slug, label }) => ({ slug, label }))} />
        <PromoStrip {...announcement} />
        <main>{children}</main>
        <Footer categories={categories()} />
      </body>
    </html>
  );
}
