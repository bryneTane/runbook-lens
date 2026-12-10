import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";
import styles from "./QueryState.module.css";

/** Renders loading and error states the same way everywhere, and the content once the data is there. */
export function QueryState<T>({ query, children }: { query: UseQueryResult<T>; children: (data: T) => ReactNode }) {
  if (query.isPending) return <p className={styles.muted}>Loading…</p>;
  if (query.isError)
    return (
      <p role="alert" className={styles.error}>
        {query.error.message}
      </p>
    );
  return children(query.data);
}
