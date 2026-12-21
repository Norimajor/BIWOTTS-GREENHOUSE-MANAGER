import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Biwotts Greenhouse Manager",
  description: "A practical farm record and greenhouse operations ledger.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
