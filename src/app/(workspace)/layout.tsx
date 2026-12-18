"use client";

import { useState, type ReactNode } from "react";
import type { Theme } from "@/types/analysis";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";
import FloatingMax from "@/components/max/FloatingMax";
import styles from "./layout.module.css";

export default function WorkspaceLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [theme, setTheme] = useState<Theme>("light");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function handleThemeChange() {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }

  return (
    <div
      className={`app-shell ${styles.shell}`}
      data-theme={theme}
    >
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className={styles.contentColumn}>
        <Header
          theme={theme}
          onThemeChange={handleThemeChange}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className={styles.mainContainer}>{children}</main>

        <footer className={styles.footer}>
          JourneyGuard AI · Hybrid ML &amp; Generative AI Customer
          Intelligence
        </footer>
      </div>

      <FloatingMax />
    </div>
  );
}
