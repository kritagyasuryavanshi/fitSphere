import type { Metadata, Viewport } from "next";
import { Anton, Inter } from "next/font/google";
import { siteUrl } from "@/lib/site";
import "./globals.css";

const anton = Anton({
  variable: "--font-anton",
  weight: "400",
  subsets: ["latin"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  // Each page names its own address without the query, so filtered copies count as one page.
  alternates: { canonical: "./" },
  openGraph: { siteName: "FitSphere", type: "website", locale: "en_IN" },
  twitter: { card: "summary_large_image" },
  title: "FitSphere",
  description: "Coach-led training for boxing, strength and conditioning, and the gym.",
  appleWebApp: { capable: true, title: "FitSphere", statusBarStyle: "default" },
};

// viewportFit cover: on iPhones the page runs to the screen edge, and env(safe-area-inset-*) tells the tab bar
// how far to stay clear of the home bar.
export const viewport: Viewport = { themeColor: "#111111", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${anton.variable} ${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
