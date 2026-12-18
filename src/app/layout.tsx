import type { Metadata } from "next";
import { DatasetProvider } from "@/context/DatasetContext";
import { AnalysisProvider } from "@/context/AnalysisContext";
import { RecoveryProvider } from "@/context/RecoveryContext";
import { ChatProvider } from "@/context/ChatContext";
import styles from "./layout.module.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "JourneyGuard AI | Customer Journey Intelligence",
  description:
    "Hybrid ML and Generative AI customer journey friction detection, risk assessment, and recovery intelligence platform.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${styles.rootBody} antialiased`}>
        <DatasetProvider>
          <AnalysisProvider>
            <RecoveryProvider>
              <ChatProvider>{children}</ChatProvider>
            </RecoveryProvider>
          </AnalysisProvider>
        </DatasetProvider>
      </body>
    </html>
  );
}
