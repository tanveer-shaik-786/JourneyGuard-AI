"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Upload,
  Users,
  BarChart3,
  Sparkles,
  Target,
  Cpu,
  History,
  FileText,
  Plus,
  ShieldCheck,
  X,
} from "lucide-react";
import styles from "./Sidebar.module.css";

interface SidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

const NAV_GROUPS = [
  {
    label: "WORKSPACE",
    items: [
      {
        name: "Overview Dashboard",
        href: "/",
        icon: LayoutDashboard,
      },
      {
        name: "Upload & Analyze",
        href: "/upload",
        icon: Upload,
      },
      {
        name: "Customer Journeys",
        href: "/journeys",
        icon: Users,
      },
    ],
  },
  {
    label: "INTELLIGENCE",
    items: [
      {
        name: "Friction Analytics",
        href: "/friction",
        icon: BarChart3,
      },
      {
        name: "AI Insights",
        href: "/insights",
        icon: Sparkles,
      },
      {
        name: "Recovery Center",
        href: "/recovery",
        icon: Target,
      },
    ],
  },
  {
    label: "MODELS & RECORDS",
    items: [
      {
        name: "ML Model Performance",
        href: "/model",
        icon: Cpu,
      },
      {
        name: "Analysis History",
        href: "/history",
        icon: History,
      },
      {
        name: "Reports",
        href: "/reports",
        icon: FileText,
      },
    ],
  },
] as const;

export default function Sidebar({
  mobileOpen = false,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();

  return (
    <>
      {mobileOpen && (
        <div
          className={styles.backdrop}
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`${styles.sidebar} ${
          mobileOpen ? styles.sidebarOpen : ""
        }`}
      >
        <div className={styles.brandRow}>
          <Link
            href="/"
            className={styles.brandTitle}
            onClick={onCloseMobile}
          >
            <ShieldCheck size={17} strokeWidth={2} />
            <span>JourneyGuard AI</span>
          </Link>

          {mobileOpen && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="btn-secondary p-1.5 lg:hidden"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <Link
          href="/upload"
          className={styles.newAnalysisBtn}
          onClick={onCloseMobile}
        >
          <Plus size={15} />
          <span>New Analysis</span>
        </Link>

        {NAV_GROUPS.map((group) => (
          <div key={group.label} className={styles.navGroup}>
            <p className={styles.groupLabel}>{group.label}</p>
            <nav className={styles.navList} aria-label={group.label}>
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onCloseMobile}
                    aria-current={isActive ? "page" : undefined}
                    className={`${styles.navLink} ${
                      isActive ? styles.navLinkActive : ""
                    }`}
                  >
                    <Icon size={15} strokeWidth={1.75} />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        ))}
      </aside>
    </>
  );
}
