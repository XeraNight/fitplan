import { useState } from "react";
import { formatDuration, formatKg } from "../../utils/format.js";
import Button from "../ui/Button.jsx";
import ErrorMessage from "../ui/ErrorMessage.jsx";
import Modal from "../ui/Modal.jsx";
import styles from "./FinishDialog.module.css";

// Summary before saving. Discard is possible, but asks once more and is shown in red.
// A workout without sets cannot be saved (Technical Design §8.6): then only Keep training or Discard.
// While a set is still being saved, Finish and save waits for it, so no set is lost (§8.7).
export default function FinishDialog({ session, saving, onFinish, onDiscard, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const sets = session.sets;
  const volume = sets.reduce((sum, s) => sum + s.weightKg * s.reps, 0);
  const prs = sets.filter((s) => s.isPR).length;
  const seconds = (Date.now() - new Date(session.startTime)) / 1000;

  const run = async (action) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  if (confirmDiscard) {
    return (
      <Modal
        title="Discard workout?"
        onClose={onClose}
        footer={
          <>
            <Button variant="danger" full loading={busy} onClick={() => run(onDiscard)}>
              Discard workout
            </Button>
            <Button variant="secondary" full onClick={() => setConfirmDiscard(false)}>
              Back
            </Button>
          </>
        }
      >
        <p className={styles.text}>
          The {sets.length} logged sets will not be saved. This cannot be undone.
        </p>
        <ErrorMessage error={error} />
      </Modal>
    );
  }

  if (sets.length === 0 && !saving) {
    return (
      <Modal
        title="Finish workout?"
        onClose={onClose}
        footer={
          <>
            <Button full onClick={onClose}>
              Keep training
            </Button>
            <Button variant="danger-text" full loading={busy} onClick={() => run(onDiscard)}>
              Discard workout
            </Button>
          </>
        }
      >
        <p className={styles.text}>
          No sets logged yet. A workout without sets is not saved: keep training, or discard it.
        </p>
        <ErrorMessage error={error} />
      </Modal>
    );
  }

  return (
    <Modal
      title="Finish workout?"
      onClose={onClose}
      footer={
        <>
          <Button full loading={busy || saving} onClick={() => run(onFinish)}>
            Finish and save
          </Button>
          <Button variant="secondary" full onClick={onClose}>
            Keep training
          </Button>
          <Button variant="danger-text" full onClick={() => setConfirmDiscard(true)}>
            Discard workout
          </Button>
        </>
      }
    >
      <dl className={styles.stats}>
        <div>
          <dt>duration</dt>
          <dd className="tabular">{formatDuration(seconds)}</dd>
        </div>
        <div>
          <dt>sets</dt>
          <dd className="tabular">{sets.length}</dd>
        </div>
        <div>
          <dt>volume</dt>
          <dd className="tabular">{formatKg(volume)}</dd>
        </div>
        <div className={styles.gold}>
          <dt>new PRs</dt>
          <dd className="tabular">{prs}</dd>
        </div>
      </dl>
      <ErrorMessage error={error} />
    </Modal>
  );
}
