"use client";

import {
  LayoutDashboard,
  Activity,
  Target,
  FileText,
} from "lucide-react";
import type { NavigationTab } from "@/types/analysis";

interface SidebarProps {
  activeTab: NavigationTab;
  onTabChange: (tab: NavigationTab) => void;
}

const navigation = [
  {
    name: "Overview",
    icon: LayoutDashboard,
  },
  {
    name: "Risk Analysis",
    icon: Activity,
  },
  {
    name: "Recovery",
    icon: Target,
  },
  {
    name: "Reports",
    icon: FileText,
  },
] as const;

export default function Sidebar({
  activeTab,
  onTabChange,
}: SidebarProps) {
  return (
    <aside className="enterprise-sidebar">
      <div className="brand px-2 pb-6">
        <span className="brand-text block text-sm font-semibold tracking-tight">
          JourneyGuard AI
        </span>
        <span className="brand-text text-muted mt-0.5 block text-[11px]">
          Customer Analytics
        </span>
      </div>

      <nav className="space-y-1">
        <p className="sidebar-section-label text-muted mb-2 px-3 text-[11px] font-medium tracking-wider uppercase">
          Workspace
        </p>

        {navigation.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.name;

          return (
            <button
              key={item.name}
              type="button"
              title={item.name}
              aria-label={item.name}
              aria-current={isActive ? "page" : undefined}
              onClick={() => onTabChange(item.name)}
              className={`nav-item ${isActive ? "active" : ""}`}
            >
              <Icon size={16} strokeWidth={1.75} />
              <span className="nav-label">{item.name}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
