import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import ExerciseBlock from "../components/session/ExerciseBlock.jsx";
import FinishDialog from "../components/session/FinishDialog.jsx";
import SessionHeader from "../components/session/SessionHeader.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";
import Spinner from "../components/ui/Spinner.jsx";
import { useActiveSession } from "../hooks/useActiveSession.js";
import styles from "./WorkoutPage.module.css";

const same = (a, b) => String(a) === String(b);

// The active workout (US2): one block per exercise of the plan, the open block logs sets.
// Without an active workout there is nothing to show, so the user goes back to the routines.
export default function WorkoutPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { session, pending, loading, error, reload, logSet, finish, discard } = useActiveSession();
  const [openId, setOpenId] = useState(null);
  const [finishing, setFinishing] = useState(Boolean(location.state?.finish));
  const [logError, setLogError] = useState(null);

  if (!session) {
    if (loading) return <Spinner />;
    if (error) {
      return (
        <main className={styles.page}>
          <ErrorMessage error={error} onRetry={reload} />
        </main>
      );
    }
    return <Navigate to="/routines" replace />;
  }

  const setsOf = (item) => session.sets.filter((s) => same(s.exerciseId, item.exerciseId));
  const pendingOf = (item) => pending.filter((p) => same(p.exerciseId, item.exerciseId));
  // the open block: the one the user tapped, otherwise the first exercise that is not done yet
  const current =
    openId ??
    (
      session.plan.find((item) => setsOf(item).length + pendingOf(item).length < item.targetSets) ??
      session.plan.at(-1)
    )?.exerciseId;

  const log = async (item, weightKg, reps) => {
    setLogError(null);
    try {
      await logSet(item.exerciseId, weightKg, reps);
    } catch (err) {
      setLogError({ exerciseId: item.exerciseId, err });
    }
  };

  const onFinish = async () => {
    const done = await finish();
    navigate(`/history/${done._id}`, { replace: true, state: { notice: "Workout saved" } });
  };

  const onDiscard = async () => {
    await discard();
    navigate("/routines", { replace: true, state: { notice: "Workout discarded" } });
  };

  return (
    <main className={styles.page}>
      <SessionHeader
        name={session.routineName}
        startTime={session.startTime}
        onFinish={() => setFinishing(true)}
      />
      {session.plan.map((item) => (
        <ExerciseBlock
          key={item.exerciseId}
          item={item}
          sets={setsOf(item)}
          pending={pendingOf(item)}
          open={same(item.exerciseId, current)}
          onOpen={() => setOpenId(item.exerciseId)}
          onLog={(weightKg, reps) => log(item, weightKg, reps)}
          error={logError && same(logError.exerciseId, item.exerciseId) ? logError.err : null}
        />
      ))}
      {finishing && (
        <FinishDialog
          session={session}
          onFinish={onFinish}
          onDiscard={onDiscard}
          onClose={() => setFinishing(false)}
        />
      )}
    </main>
  );
}
