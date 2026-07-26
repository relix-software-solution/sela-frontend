import type { Metadata } from "next";
import { Providers } from "./providers";
import "./globals.css";
import "leaflet/dist/leaflet.css";

export const metadata: Metadata = {
  title: {
    default: "Sela Platform",
    template: "%s | SELA",
  },
  description: "SELA Digital Advertising Platform dashboard.",
};

import { Tajawal } from "next/font/google";

const tajawal = Tajawal({
  subsets: ["arabic"],
  weight: ["200", "300", "400", "500", "700", "800", "900"],
  variable: "--font-tajawal",
  display: "swap",
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={tajawal.variable}>
      <body className={tajawal.className}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
