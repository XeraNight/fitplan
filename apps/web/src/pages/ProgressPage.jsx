import { useState } from "react";
import { useNavigate } from "react-router-dom";
import ExerciseSelect from "../components/analytics/ExerciseSelect.jsx";
import PRSummaryGrid from "../components/analytics/PRSummaryGrid.jsx";
import ProgressChart, { METRICS } from "../components/analytics/ProgressChart.jsx";
import AppShell from "../components/layout/AppShell.jsx";
import Button from "../components/ui/Button.jsx";
import Chips from "../components/ui/Chips.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";
import Spinner from "../components/ui/Spinner.jsx";
import { useProgress } from "../hooks/useProgress.js";
import styles from "./ProgressPage.module.css";

// US3: the chart of one exercise and the record of every exercise.
export default function ProgressPage() {
  const navigate = useNavigate();
  const { records, exerciseId, choose, points, error, reload } = useProgress();
  const [metric, setMetric] = useState("topWeightKg");

  // the cards can be far below the chart on a phone
  const showInChart = (id) => {
    choose(id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <AppShell title="Progress">
      <ErrorMessage error={error} onRetry={reload} />
      {!records && !error && <Spinner />}
      {records?.length === 0 && (
        <EmptyState
          title="No records yet"
          text="Finish a workout and your heaviest weights appear here."
          action={<Button onClick={() => navigate("/routines")}>Choose a routine</Button>}
        />
      )}
      {records?.length > 0 && (
        <div className={styles.columns}>
          <section className={styles.chart}>
            <ExerciseSelect records={records} value={exerciseId} onChange={choose} />
            <Chips
              label="Value in the chart"
              options={METRICS}
              value={metric}
              onChange={setMetric}
            />
            {points && <ProgressChart key={exerciseId} points={points} metric={metric} />}
            {!points && !error && (
              <div className={styles.loading}>
                <Spinner />
              </div>
            )}
          </section>
          <section>
            <h2 className={styles.heading}>Personal records</h2>
            <PRSummaryGrid records={records} selectedId={exerciseId} onSelect={showInChart} />
          </section>
        </div>
      )}
    </AppShell>
  );
}
