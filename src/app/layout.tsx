import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "JourneyGuard AI | Customer Intelligence",
  description:
    "AI-powered customer journey friction detection, risk analysis and intelligent recovery assistant.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
