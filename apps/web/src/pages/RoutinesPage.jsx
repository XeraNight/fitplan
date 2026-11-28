import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import AppShell from "../components/layout/AppShell.jsx";
import RoutineCard from "../components/routines/RoutineCard.jsx";
import Button from "../components/ui/Button.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";
import Modal from "../components/ui/Modal.jsx";
import Spinner from "../components/ui/Spinner.jsx";
import SuccessMessage from "../components/ui/SuccessMessage.jsx";
import UnfinishedSessionBanner from "../components/session/UnfinishedSessionBanner.jsx";
import { useActiveSession } from "../hooks/useActiveSession.js";
import { useRoutines } from "../hooks/useRoutines.js";
import styles from "./RoutinesPage.module.css";

export default function RoutinesPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { routines, error, loading, reload, remove } = useRoutines();
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);
  const [notice, setNotice] = useState(location.state?.notice ?? null);
  const active = useActiveSession();
  const [startingId, setStartingId] = useState(null);
  const [startError, setStartError] = useState(null);
  const [discarding, setDiscarding] = useState(false);
  const [discardBusy, setDiscardBusy] = useState(false);
  const clearNotice = useCallback(() => setNotice(null), []);

  // The editor sends its confirmation in the history entry: remove it there,
  // otherwise a reload of the page would show it again.
  useEffect(() => {
    if (location.state?.notice) navigate(location.pathname, { replace: true, state: null });
  }, [location, navigate]);

  const create = () => navigate("/routines/new");

  // R-3: a second workout cannot start; the server answers 409 and the banner offers the open one.
  const startWorkout = async (routine) => {
    setStartingId(routine._id);
    setStartError(null);
    try {
      await active.start(routine._id);
      navigate("/workout");
    } catch (err) {
      setStartError(err);
      if (err.code === "ACTIVE_SESSION_EXISTS") active.reload();
      setStartingId(null);
    }
  };

  const confirmDiscard = async () => {
    setDiscardBusy(true);
    try {
      await active.discard();
      setStartError(null);
      setNotice("Workout discarded");
      setDiscarding(false);
    } catch (err) {
      setStartError(err);
    } finally {
      setDiscardBusy(false);
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await remove(toDelete._id);
      setNotice(`Routine "${toDelete.name}" deleted`);
      setToDelete(null);
    } catch (err) {
      setDeleteError(err);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppShell
      title="Workout Routines"
      bottomAction={
        routines.length > 0 && (
          <Button full onClick={create}>
            + Create routine
          </Button>
        )
      }
    >
      <SuccessMessage message={notice} onClose={clearNotice} />
      {active.session && (
        <UnfinishedSessionBanner
          session={active.session}
          onContinue={() => navigate("/workout")}
          onFinish={() => navigate("/workout", { state: { finish: true } })}
          onDiscard={() => setDiscarding(true)}
        />
      )}
      <ErrorMessage error={startError} />
      <ErrorMessage error={error} onRetry={reload} />
      {loading && routines.length === 0 && <Spinner />}
      {!loading && !error && routines.length === 0 && (
        <EmptyState
          title="No routines yet"
          text="Create your first workout template, e.g. Push Day."
          action={<Button onClick={create}>Create routine</Button>}
        />
      )}
      {routines.map((routine) => (
        <RoutineCard
          key={routine._id}
          routine={routine}
          onDelete={setToDelete}
          onStart={startWorkout}
          starting={startingId === routine._id}
        />
      ))}

      {toDelete && (
        <Modal
          title="Delete routine?"
          onClose={() => setToDelete(null)}
          footer={
            <>
              <Button variant="danger" full loading={deleting} onClick={confirmDelete}>
                Delete {toDelete.name}
              </Button>
              <Button variant="secondary" full onClick={() => setToDelete(null)}>
                Keep it
              </Button>
            </>
          }
        >
          <p className={styles.confirm}>
            <b>{toDelete.name}</b> will be deleted. This cannot be undone.
          </p>
          <ErrorMessage error={deleteError} />
        </Modal>
      )}
      {discarding && active.session && (
        <Modal
          title="Discard workout?"
          onClose={() => setDiscarding(false)}
          footer={
            <>
              <Button variant="danger" full loading={discardBusy} onClick={confirmDiscard}>
                Discard workout
              </Button>
              <Button variant="secondary" full onClick={() => setDiscarding(false)}>
                Keep it
              </Button>
            </>
          }
        >
          <p className={styles.confirm}>
            <b>{active.session.routineName}</b> and its {active.session.sets.length} logged sets
            will not be saved.
          </p>
        </Modal>
      )}
    </AppShell>
  );
}
