import { useState } from "react";
import { useExercises } from "../../hooks/useExercises.js";
import Chips from "../ui/Chips.jsx";
import Modal from "../ui/Modal.jsx";
import Spinner from "../ui/Spinner.jsx";
import ErrorMessage from "../ui/ErrorMessage.jsx";
import styles from "./ExercisePicker.module.css";

const CATEGORIES = [
  ["", "All"],
  ...["Chest", "Back", "Legs", "Shoulders", "Arms", "Core"].map((name) => [name, name]),
];

// Bottom sheet: search the catalog or filter by muscle group, add an exercise with one tap.
export default function ExercisePicker({ onPick, onClose }) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const { data, error, loading, reload } = useExercises({ category, q });

  return (
    <Modal title="Add exercise" onClose={onClose}>
      <input
        className={styles.search}
        type="search"
        placeholder="Search exercises"
        value={q}
        onChange={(event) => setQ(event.target.value)}
        aria-label="Search exercises"
      />
      <Chips label="Muscle group" options={CATEGORIES} value={category} onChange={setCategory} />
      <ErrorMessage error={error} onRetry={reload} />
      {loading && !data ? (
        <Spinner />
      ) : (
        <ul className={styles.list}>
          {data?.map((exercise) => (
            <li key={exercise._id}>
              <button
                type="button"
                className={styles.row}
                onClick={() => onPick(exercise)}
                aria-label={`Add ${exercise.name}, ${exercise.primaryMuscle}, ${exercise.equipment}`}
              >
                <span className={styles.text}>
                  <b>{exercise.name}</b>
                  <small>
                    {exercise.primaryMuscle} · {exercise.equipment}
                  </small>
                </span>
                <span className={styles.plus} aria-hidden="true">
                  +
                </span>
              </button>
            </li>
          ))}
          {data?.length === 0 && <li className={styles.none}>No exercise found.</li>}
        </ul>
      )}
    </Modal>
  );
}
