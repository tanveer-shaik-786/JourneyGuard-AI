"use client";

import styles from "./ModelParameters.module.css";

interface ModelParametersProps {
  algorithm: string;
  modelVersion: string;
  preprocessing: string[];
  hyperparameters: Record<string, number | string>;
  runtime?: string;
}

export default function ModelParameters({
  algorithm,
  modelVersion,
  preprocessing,
  hyperparameters,
  runtime,
}: ModelParametersProps) {
  return (
    <section className={styles.card}>
      <h2 className={styles.title}>Pipeline &amp; Hyperparameters</h2>
      <p className={styles.subtitle}>
        Preprocessing ({preprocessing.join(" + ")}) fitted strictly on
        training data.
      </p>

      <div className={styles.paramGrid}>
        {Object.entries(hyperparameters).map(([key, value]) => (
          <div key={key} className={styles.paramItem}>
            <span className={styles.paramKey}>{key}</span>
            <span className={styles.paramVal}>{String(value)}</span>
          </div>
        ))}
      </div>

      <div className={styles.metaRow}>
        <span>Algorithm: {algorithm}</span>
        <span>Version: {modelVersion}</span>
        {runtime && <span>Runtime: {runtime}</span>}
      </div>
    </section>
  );
}
