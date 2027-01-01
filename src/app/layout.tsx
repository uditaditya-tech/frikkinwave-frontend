import type { Metadata } from "next";
import { Anton, Inter } from "next/font/google";
import { Curtain } from "@/shell/curtain";
import { Header } from "@/shell/header";
import { Providers } from "@/shell/providers";
import "./globals.css";

const anton = Anton({
  weight: "400",
  subsets: ["latin", "latin-ext"],
  variable: "--font-anton",
});
const inter = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: { default: "Frikkinwave", template: "%s · Frikkinwave" },
  description:
    "Where musicians find each other: bands, auditions, jams and concerts.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${anton.variable} ${inter.variable}`}>
      <body className="min-h-dvh">
        <Providers>
          <a
            href="#content"
            className="absolute -top-20 left-4 z-20 border-2 border-ink bg-card px-4 py-2 focus:top-3"
          >
            Skip to the content
          </a>
          <Header />
          <main
            id="content"
            className="mx-auto max-w-5xl px-4 pt-8 pb-28 sm:pt-12 md:pb-12"
          >
            <Curtain>{children}</Curtain>
          </main>
        </Providers>
      </body>
    </html>
  );
}
