import type { Metadata } from "next";
import { DatasetProvider } from "@/context/DatasetContext";
import { AnalysisProvider } from "@/context/AnalysisContext";
import { RecoveryProvider } from "@/context/RecoveryContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "JourneyGuard AI | Customer Journey Intelligence",
  description:
    "Enterprise customer journey friction detection, risk assessment, and recovery intelligence platform.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <DatasetProvider>
          <AnalysisProvider>
            <RecoveryProvider>{children}</RecoveryProvider>
          </AnalysisProvider>
        </DatasetProvider>
      </body>
    </html>
  );
}
