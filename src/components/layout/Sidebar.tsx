"use client";

import {
  LayoutDashboard,
  Activity,
  Target,
  FileText,
  ShieldCheck,
  Sparkles,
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
    <aside className="sidebar glass">
      <div className="brand flex items-center gap-3">
        <div
          className="
            flex h-11 w-11 shrink-0 items-center justify-center
            rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600
            shadow-lg shadow-violet-500/20
          "
        >
          <ShieldCheck size={25} className="text-white" />
        </div>

        <div className="brand-text">
          <h1 className="text-base font-bold">
            JourneyGuard
            <span className="text-primary"> AI</span>
          </h1>
          <p className="text-muted text-[10px]">
            JOURNEY INTELLIGENCE
          </p>
        </div>
      </div>

      <nav className="mt-12 space-y-2">
        <p
          className="
            nav-label text-muted mb-4 px-3
            text-[10px] font-semibold tracking-widest
          "
        >
          WORKSPACE
        </p>

        {navigation.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.name}
              title={item.name}
              aria-label={item.name}
              aria-current={
                activeTab === item.name ? "page" : undefined
              }
              onClick={() => onTabChange(item.name)}
              className={`nav-item ${
                activeTab === item.name ? "active" : ""
              }`}
            >
              <Icon size={19} />
              <span className="nav-label">{item.name}</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar-footer glass mt-auto p-4">
        <Sparkles size={20} className="text-primary mb-3" />
        <p className="text-sm font-semibold">
          Intelligent workspace
        </p>
        <p className="text-muted mt-2 text-xs leading-5">
          Discover friction, understand risk and recover smarter.
        </p>
        <div className="mt-4 flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <span className="text-muted text-xs">
            Demo environment
          </span>
        </div>
      </div>
    </aside>
  );
}
