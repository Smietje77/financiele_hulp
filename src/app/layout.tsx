import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Financiële Hulp - Bankafschriften Analyzer",
  description: "Analyseer je ING bankafschriften lokaal en privé",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="nl">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
