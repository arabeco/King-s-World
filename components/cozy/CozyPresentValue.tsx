import type { ReactNode } from "react";
import styles from "./cozy-present-value.module.css";

export default function CozyPresentValue({ label, current, future }: {
  label: string;
  current: ReactNode;
  future?: ReactNode;
}) {
  return <span className={styles.value}>
    <span className={styles.label}>{label}</span>
    <strong className={styles.current}>{current}</strong>
    {future != null && <span className={styles.future}>{future}</span>}
  </span>;
}
