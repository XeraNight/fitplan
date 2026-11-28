import SetRow from "../session/SetRow.jsx";
import styles from "./SessionDetail.module.css";

// Every set of a finished workout, grouped by exercise in the order of the plan; PRs highlighted.
export default function SessionDetail({ session }) {
  const groups = session.plan
    .map((item) => ({
      item,
      sets: session.sets.filter((s) => String(s.exerciseId) === String(item.exerciseId)),
    }))
    .filter((g) => g.sets.length > 0);

  if (groups.length === 0)
    return <p className={styles.empty}>No sets were logged in this workout.</p>;

  return groups.map(({ item, sets }) => (
    <section key={item.exerciseId} className={styles.block}>
      <h3>{item.exerciseName}</h3>
      {sets.map((set) => (
        <SetRow
          key={set._id}
          number={set.setNumber}
          weightKg={set.weightKg}
          reps={set.reps}
          isPR={set.isPR}
        />
      ))}
    </section>
  ));
}
