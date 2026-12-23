import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Morgan Ceramics — Handmade Pottery",
  description:
    "Explore Morgan’s handmade pottery, from everyday mugs and bowls to sculptural vases.",
  icons: { icon: "/favicon.svg" },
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
