import { FlaskConical, ListChecks } from "lucide-react";
import { Navigate, NavLink, Route, Routes } from "react-router";
import { EvalsPage } from "./features/evals/EvalsPage";
import { RunListPage } from "./features/runs/RunListPage";
import { RunPage } from "./features/runs/RunPage";
import styles from "./App.module.css";

export function App() {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <span className={styles.brand}>Runbook Lens</span>
        <nav className={styles.nav} aria-label="Main">
          <NavLink to="/runs" className="with-icon">
            <ListChecks size={16} aria-hidden /> Runs
          </NavLink>
          <NavLink to="/evals" className="with-icon">
            <FlaskConical size={16} aria-hidden /> Evals
          </NavLink>
        </nav>
      </header>
      <main className={styles.main}>
        <Routes>
          <Route path="/" element={<Navigate to="/runs" replace />} />
          <Route path="/runs" element={<RunListPage />} />
          <Route path="/runs/:runId" element={<RunPage />} />
          <Route path="/evals" element={<EvalsPage />} />
          <Route path="*" element={<p>This page does not exist.</p>} />
        </Routes>
      </main>
    </div>
  );
}
