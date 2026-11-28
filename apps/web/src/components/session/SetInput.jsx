import { useState } from "react";
import Button from "../ui/Button.jsx";
import NumberStepper from "../ui/NumberStepper.jsx";
import styles from "./SetInput.module.css";

// R-2 in the app: the weight stays between 1 and 499 kg, whole kilograms (the server checks it again).
export const MIN_WEIGHT = 1;
export const MAX_WEIGHT = 499;

// Values start from the previous set (or the routine target), so most sets need 0 or 1 tap
// before "Log set" (Technical Design §4.5: a set in under 3 seconds).
export default function SetInput({ initialWeight, initialReps, setNumber, onLog }) {
  const [weightKg, setWeightKg] = useState(initialWeight);
  const [reps, setReps] = useState(initialReps);

  return (
    <div className={styles.input}>
      <NumberStepper
        label="Weight"
        value={weightKg}
        onChange={setWeightKg}
        min={MIN_WEIGHT}
        max={MAX_WEIGHT}
        steps={[5, 1]}
        suffix="kg"
      />
      <NumberStepper label="Reps" value={reps} onChange={setReps} min={1} max={100} suffix="reps" />
      <Button full className={styles.log} onClick={() => onLog(weightKg, reps)}>
        Log set {setNumber}
      </Button>
    </div>
  );
}
