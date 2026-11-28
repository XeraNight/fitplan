import PRBadge from "./PRBadge.jsx";
import styles from "./SetRow.module.css";

// One logged set: "2  85 kg × 6" + the PR badge, or "saving…" until the server answers.
export default function SetRow({ number, weightKg, reps, isPR, saving }) {
  return (
    <div className={`${styles.row} ${isPR ? styles.pr : ""}`}>
      <span className={styles.number}>{number}</span>
      <b className="tabular">
        {weightKg} kg × {reps}
      </b>
      {saving ? (
        <small className={styles.saving}>saving…</small>
      ) : isPR ? (
        <PRBadge />
      ) : (
        <span className={styles.ok} aria-label="saved">
          ✓
        </span>
      )}
    </div>
  );
}
