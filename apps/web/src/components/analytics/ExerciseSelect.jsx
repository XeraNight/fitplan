import styles from "./ExerciseSelect.module.css";

// The exercises the user has trained. A native <select>, so the phone shows its own picker.
export default function ExerciseSelect({ records, value, onChange }) {
  return (
    <select
      className={styles.select}
      aria-label="Exercise"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    >
      {records.map((record) => (
        <option key={record.exerciseId} value={record.exerciseId}>
          {record.exerciseName}
        </option>
      ))}
    </select>
  );
}
