import ErrorMessage from "../ui/ErrorMessage.jsx";
import SetInput from "./SetInput.jsx";
import SetRow from "./SetRow.jsx";
import styles from "./ExerciseBlock.module.css";

const DEFAULT_WEIGHT = 20; // an empty barbell, used only for the very first set of an exercise

// One exercise of the workout. The open block shows the logged sets and the input;
// the others show only how many sets are done. Tapping a block opens it.
// The routine's number of sets is also the limit: when they are logged, the input disappears.
export default function ExerciseBlock({ item, sets, pending, open, onOpen, onLog, error }) {
  const last = sets.at(-1);
  const done = sets.length + pending.length;
  const complete = done >= item.targetSets;
  const target = `${item.targetSets} × ${item.repMin === item.repMax ? item.repMin : `${item.repMin}–${item.repMax}`}`;

  return (
    <section className={`${styles.block} ${open ? "" : styles.muted}`}>
      <button type="button" className={styles.head} onClick={onOpen} aria-expanded={open}>
        <h2>{item.exerciseName}</h2>
        <span className={styles.meta}>{open ? target : `${done} / ${item.targetSets} sets`}</span>
      </button>
      {open && (
        <>
          {sets.map((set) => (
            <SetRow
              key={set._id}
              number={set.setNumber}
              weightKg={set.weightKg}
              reps={set.reps}
              isPR={set.isPR}
            />
          ))}
          {pending.map((p, i) => (
            <SetRow
              key={p.tempId}
              number={sets.length + i + 1}
              weightKg={p.weightKg}
              reps={p.reps}
              saving
            />
          ))}
          <ErrorMessage error={error} />
          {complete ? (
            <p className={styles.complete}>All {item.targetSets} sets done</p>
          ) : (
            <SetInput
              key={`${item.exerciseId}-${sets.length}`}
              initialWeight={last?.weightKg ?? DEFAULT_WEIGHT}
              initialReps={last?.reps ?? item.repMin}
              setNumber={done + 1}
              onLog={onLog}
            />
          )}
        </>
      )}
    </section>
  );
}
