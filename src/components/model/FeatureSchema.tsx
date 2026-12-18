"use client";

import type { FeatureSchemaMetadata } from "@/types/model";
import styles from "./FeatureSchema.module.css";

interface FeatureSchemaProps {
  schema: FeatureSchemaMetadata;
}

export default function FeatureSchema({ schema }: FeatureSchemaProps) {
  return (
    <section className={styles.card}>
      <h2 className={styles.title}>
        Feature Schema &amp; Leakage Prevention
      </h2>
      <p className={styles.subtitle}>
        Identifiers and post-outcome feedback are strictly excluded
        from ONNX inference.
      </p>

      <div className={styles.section}>
        <p className={styles.sectionTitle}>
          Included Features ({schema.featureOrder.length})
        </p>
        <div className={styles.chipGroup}>
          {schema.featureOrder.map((feature) => (
            <span key={feature} className={styles.chip}>
              {feature}
            </span>
          ))}
        </div>
      </div>

      <div className={styles.section}>
        <p className={styles.sectionTitle}>
          Excluded Columns ({schema.excludedColumns.length})
        </p>
        <div className={styles.chipGroup}>
          {schema.excludedColumns.map((col) => (
            <span key={col} className={styles.chipExcluded}>
              {col}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
