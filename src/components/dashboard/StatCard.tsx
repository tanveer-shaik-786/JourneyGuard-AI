"use client";

import type { LucideIcon } from "lucide-react";
import { motion } from "framer-motion";

interface StatCardProps {
  title: string;
  value: string | number;
  description: string;
  icon: LucideIcon;
  color: string;
}

export default function StatCard({
  title,
  value,
  description,
  icon: Icon,
  color,
}: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="glass glass-hover relative overflow-hidden p-5"
    >
      <div
        className="
          pointer-events-none absolute -right-10 -top-10
          h-32 w-32 rounded-full blur-3xl
        "
        style={{
          background: color,
          opacity: 0.1,
        }}
      />

      <div
        className="
          mb-5 flex h-11 w-11 items-center justify-center
          rounded-2xl
        "
        style={{
          background: `${color}20`,
          color,
        }}
      >
        <Icon size={21} />
      </div>

      <p className="text-muted text-xs font-medium">{title}</p>

      <h2 className="mt-2 text-2xl font-bold tracking-tight md:text-3xl">
        {value}
      </h2>

      <p className="text-muted mt-3 text-xs leading-5">
        {description}
      </p>
    </motion.div>
  );
}
