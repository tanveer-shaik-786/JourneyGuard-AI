"use client";

import {
  Moon,
  Sun,
  Sparkles,
  UserRound,
} from "lucide-react";

import type { Theme, NavigationTab } from "@/types/analysis";

interface HeaderProps {
  theme: Theme;
  activeTab: NavigationTab;
  onThemeChange: () => void;
}

export default function Header({
  theme,
  activeTab,
  onThemeChange,
}: HeaderProps) {
  return (
    <header
      className="
        glass mb-7 flex items-center justify-between gap-3
        px-5 py-4
      "
    >
      <div>
        <p className="text-muted text-xs">
          Workspace / {activeTab}
        </p>
        <p className="mt-1 text-sm font-semibold">
          Customer Intelligence
        </p>
      </div>

      <div className="flex items-center gap-3">
        <div
          className="
            hidden items-center gap-2 rounded-full
            bg-violet-500/10 px-4 py-2 sm:flex
          "
        >
          <Sparkles size={15} className="text-primary" />
          <span className="text-primary text-xs">
            Prototype V0.1
          </span>
        </div>

        <button
          className="glass-button"
          onClick={onThemeChange}
          aria-label="Toggle color theme"
        >
          {theme === "dark" ? (
            <Sun size={18} />
          ) : (
            <Moon size={18} />
          )}
        </button>

        <div
          className="
            flex h-10 w-10 items-center justify-center
            rounded-full bg-gradient-to-br from-violet-500
            to-blue-500 text-white
          "
          aria-label="Demo user"
        >
          <UserRound size={18} />
        </div>
      </div>
    </header>
  );
}
