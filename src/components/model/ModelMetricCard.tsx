"use client";

import styles from "./ModelMetricCard.module.css";

interface ModelMetricCardProps {
  label: string;
  value: string;
  subtitle: string;
}

export default function ModelMetricCard({
  label,
  value,
  subtitle,
}: ModelMetricCardProps) {
  return (
    <div className={styles.card}>
      <p className={styles.label}>{label}</p>
      <p className={styles.value}>{value}</p>
      <p className={styles.subtitle}>{subtitle}</p>
    </div>
  );
}
