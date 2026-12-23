import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Morgan Ceramics — Handmade Pottery",
  description:
    "Explore Morgan’s handmade pottery, from everyday mugs and bowls to sculptural vases.",
  icons: {
    icon: [
      { url: "/favicon.ico?v=11", sizes: "16x16 32x32 48x48" },
      { url: "/favicon-32.png?v=11", type: "image/png", sizes: "32x32" },
      { url: "/favicon.svg?v=11", type: "image/svg+xml", sizes: "any" },
    ],
    apple: [{ url: "/apple-touch-icon.png?v=11", sizes: "180x180" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
