import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import AppShell from "../components/layout/AppShell.jsx";
import ExerciseBlock from "../components/session/ExerciseBlock.jsx";
import FinishDialog from "../components/session/FinishDialog.jsx";
import SessionHeader from "../components/session/SessionHeader.jsx";
import Button from "../components/ui/Button.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";
import Spinner from "../components/ui/Spinner.jsx";
import { useActiveSession } from "../hooks/useActiveSession.js";
import styles from "./WorkoutPage.module.css";

const same = (a, b) => String(a) === String(b);

// The active workout (US2): one block per exercise of the plan, the open block logs sets.
// A running workout is shown without the tab bar (focus mode). Without one, the Workout tab
// shows the normal frame with a way to the routines, where a workout is started.
export default function WorkoutPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { session, pending, loading, error, reload, logSet, finish, discard } = useActiveSession();
  const [openId, setOpenId] = useState(null);
  const [finishing, setFinishing] = useState(Boolean(location.state?.finish));
  const [logError, setLogError] = useState(null);

  if (!session) {
    if (loading) return <Spinner />;
    return (
      <AppShell title="Workout">
        {error ? (
          <ErrorMessage error={error} onRetry={reload} />
        ) : (
          <EmptyState
            title="No workout in progress"
            text="Start a workout from one of your routines."
            action={<Button onClick={() => navigate("/routines")}>Choose a routine</Button>}
          />
        )}
      </AppShell>
    );
  }

  const setsOf = (item) => session.sets.filter((s) => same(s.exerciseId, item.exerciseId));
  const pendingOf = (item) => pending.filter((p) => same(p.exerciseId, item.exerciseId));
  const doneOf = (item) => setsOf(item).length + pendingOf(item).length;
  // the open block: the one the user tapped, otherwise the first exercise that is not done yet;
  // when every exercise has its sets, no block opens by itself and Finish is offered
  const nextUndone = session.plan.find((item) => doneOf(item) < item.targetSets);
  const current = openId ?? nextUndone?.exerciseId;

  const log = async (item, weightKg, reps) => {
    setLogError(null);
    // the last planned set of a block opened by hand: the next exercise opens by itself
    if (doneOf(item) + 1 >= item.targetSets) setOpenId(null);
    try {
      await logSet(item.exerciseId, weightKg, reps);
    } catch (err) {
      // the set was not saved: show it at its exercise, not hidden behind the Finish dialog
      setLogError({ exerciseId: item.exerciseId, err });
      setOpenId(item.exerciseId);
      setFinishing(false);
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
      {!nextUndone && (
        <section className={styles.allDone}>
          <p>All planned sets are logged.</p>
          <Button full onClick={() => setFinishing(true)}>
            Finish workout
          </Button>
        </section>
      )}
      {finishing && (
        <FinishDialog
          session={session}
          saving={pending.length > 0}
          onFinish={onFinish}
          onDiscard={onDiscard}
          onClose={() => setFinishing(false)}
        />
      )}
    </main>
  );
}
