import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import AccentProvider from "@/components/layout/AccentProvider";

const ppnmBook = localFont({
  src: "../fonts/PPNM-Book.woff2",
  variable: "--font-ppnm-book",
  weight: "400",
  display: "swap",
  adjustFontFallback: "Arial",
  fallback: ["system-ui", "-apple-system", "Helvetica Neue", "Arial", "sans-serif"],
});

const ppnmMedium = localFont({
  src: "../fonts/PPNM-Medium.woff2",
  variable: "--font-ppnm-medium",
  weight: "500",
  display: "swap",
  adjustFontFallback: "Arial",
  fallback: ["system-ui", "-apple-system", "Helvetica Neue", "Arial", "sans-serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://masonboulier.com"),
  title: "Mason Boulier",
  description: "Mason Boulier's developer portfolio",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${ppnmBook.variable} ${ppnmMedium.variable}`}>
      <body className="antialiased">
        <AccentProvider>{children}</AccentProvider>
      </body>
    </html>
  );
}
