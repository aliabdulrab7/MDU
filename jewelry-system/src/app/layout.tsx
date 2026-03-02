import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "JewelryPro - Inventory Management System",
  description:
    "Professional jewelry inventory and sales management platform for gold and diamond businesses",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
