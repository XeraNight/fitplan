import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import * as sessionsApi from "../api/sessionsApi.js";
import SessionDetail from "../components/history/SessionDetail.jsx";
import AppShell from "../components/layout/AppShell.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";
import Spinner from "../components/ui/Spinner.jsx";
import SuccessMessage from "../components/ui/SuccessMessage.jsx";
import { useAsync } from "../hooks/useAsync.js";
import { formatDate, formatDuration, formatNumber, formatTime } from "../utils/format.js";
import styles from "./SessionDetailPage.module.css";

// US4: one finished workout with every set; another user's workout answers "does not exist".
export default function SessionDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const {
    data: session,
    error,
    loading,
    reload,
  } = useAsync(() => sessionsApi.getSession(id), [id]);
  const [notice, setNotice] = useState(location.state?.notice ?? null);
  const clearNotice = useCallback(() => setNotice(null), []);

  // "Workout saved" comes from the workout screen: remove it from the history entry,
  // so a reload does not show it again.
  useEffect(() => {
    if (location.state?.notice) navigate(location.pathname, { replace: true, state: null });
  }, [location, navigate]);

  const prs = session?.sets.filter((s) => s.isPR).length ?? 0;

  return (
    <AppShell title={session?.routineName ?? "Workout"} backTo="/history">
      <SuccessMessage message={notice} onClose={clearNotice} />
      <ErrorMessage error={error} onRetry={reload} />
      {loading && !session && <Spinner />}
      {session && (
        <>
          <p className={styles.meta}>
            {formatDate(session.startTime)} · {formatTime(session.startTime)} ·{" "}
            {formatDuration(session.durationSec)}
          </p>
          <dl className={styles.stats}>
            <div>
              <dt>kg volume</dt>
              <dd className="tabular">{formatNumber(session.totalVolumeKg)}</dd>
            </div>
            <div>
              <dt>sets</dt>
              <dd className="tabular">{session.sets.length}</dd>
            </div>
            <div className={styles.gold}>
              <dt>PRs</dt>
              <dd className="tabular">{prs}</dd>
            </div>
          </dl>
          <SessionDetail session={session} />
        </>
      )}
    </AppShell>
  );
}
