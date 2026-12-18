"use client";

import ModelDashboard from "@/components/model/ModelDashboard";
import styles from "./page.module.css";

export default function ModelPage() {
  return (
    <div className={styles.wrapper}>
      <ModelDashboard />
    </div>
  );
}
