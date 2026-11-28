import { Fragment } from "react";
import AppShell from "../components/layout/AppShell.jsx";
import SessionListItem from "../components/history/SessionListItem.jsx";
import Button from "../components/ui/Button.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";
import Spinner from "../components/ui/Spinner.jsx";
import { useHistory } from "../hooks/useHistory.js";
import { formatWeek } from "../utils/format.js";
import styles from "./HistoryPage.module.css";

// US4: finished workouts, newest first, grouped by week, 20 at a time.
export default function HistoryPage() {
  const { items, loading, error, hasMore, loadMore, reload } = useHistory();

  return (
    <AppShell title="History">
      <ErrorMessage error={error} onRetry={reload} />
      {loading && items.length === 0 && <Spinner />}
      {!loading && !error && items.length === 0 && (
        <EmptyState title="No workouts yet" text="Finish a workout and it appears here." />
      )}
      {items.map((item, i) => {
        const week = formatWeek(item.startTime);
        const newWeek = i === 0 || week !== formatWeek(items[i - 1].startTime);
        return (
          <Fragment key={item.id}>
            {newWeek && <h2 className={styles.week}>{week}</h2>}
            <SessionListItem item={item} />
          </Fragment>
        );
      })}
      {hasMore && (
        <Button variant="secondary" full loading={loading} onClick={loadMore}>
          Load more
        </Button>
      )}
    </AppShell>
  );
}
