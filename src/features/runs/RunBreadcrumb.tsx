import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { runListQuery } from "../../api/queries";
import { lineage } from "../../domain/runList";
import styles from "./RunBreadcrumb.module.css";

/** Where this run sits: the run list, then each parent run down to this one. */
export function RunBreadcrumb({ runId }: { runId: string }) {
  const list = useQuery(runListQuery).data;
  const chain = lineage(list?.runs ?? [], runId);

  return (
    <nav aria-label="Breadcrumb">
      <ol className={styles.trail}>
        <li>
          <Link to="/runs">Runs</Link>
        </li>
        {chain.map((entry) => (
          <li key={entry.runId}>
            {entry.runId === runId ? (
              <span aria-current="page">
                {entry.workflow} {entry.version}
              </span>
            ) : (
              <Link to={`/runs/${entry.runId}`}>
                {entry.workflow} {entry.version}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
