import { formatDay, formatKg } from "../../utils/format.js";
import styles from "./PRSummaryGrid.module.css";

// One card per trained exercise: its heaviest weight and the day of the record.
// A tap shows the exercise in the chart.
export default function PRSummaryGrid({ records, selectedId, onSelect }) {
  return (
    <ul className={styles.grid}>
      {records.map((record) => (
        <li key={record.exerciseId}>
          <button
            type="button"
            className={`${styles.card} ${record.exerciseId === selectedId ? styles.on : ""}`}
            aria-pressed={record.exerciseId === selectedId}
            onClick={() => onSelect(record.exerciseId)}
          >
            <span className={styles.name}>{record.exerciseName}</span>
            <b className="tabular">{formatKg(record.maxWeightKg)}</b>
            <span className={styles.date}>{formatDay(record.maxWeightAt)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
