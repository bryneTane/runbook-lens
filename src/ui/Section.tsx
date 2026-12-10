import { useId, type ReactNode } from "react";
import styles from "./Section.module.css";

/** A titled part of a panel. The title names the region for assistive technology and for tests. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={styles.section}>
      <h3 id={id} className={styles.title}>
        {title}
      </h3>
      {children}
    </section>
  );
}
