"use client";

interface StatCardProps {
  title: string;
  value: string | number;
  description: string;
  accentColor?: string;
}

export default function StatCard({
  title,
  value,
  description,
  accentColor,
}: StatCardProps) {
  return (
    <div className="surface-card p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-muted text-xs font-medium">{title}</p>
        {accentColor && (
          <span
            className="h-2 w-2 rounded-full"
            style={{ background: accentColor }}
          />
        )}
      </div>

      <p className="mt-2.5 text-2xl font-semibold tracking-tight tabular-nums md:text-[28px]">
        {value}
      </p>

      <p className="text-muted mt-2 text-xs">{description}</p>
    </div>
  );
}
