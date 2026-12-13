import { useState } from "react";
import styles from "./NumberStepper.module.css";

// Number field with step buttons, e.g. steps={[5, 1]} -> −5 −1 [value] +1 +5. Clamped to min..max.
// Whole numbers only: a typed 62.5 or 62,5 keeps 62 and says so (Technical Design §8.2).
export default function NumberStepper({
  label,
  value,
  onChange,
  min,
  max,
  steps = [1],
  suffix,
  format = String,
}) {
  // the text being typed: kept while the field has focus, so "62." does not turn into "62"
  // and the next digit into 625
  const [draft, setDraft] = useState(null);
  const clamp = (n) => Math.min(max, Math.max(min, n));
  const change = (delta) => onChange(clamp(value + delta));

  const onType = (event) => {
    const text = event.target.value.replace(/[^\d.,]/g, "");
    const whole = text.split(/[.,]/)[0];
    if (whole === "") return setDraft(text);
    const n = clamp(Number(whole));
    onChange(n);
    // a number outside min..max is shown limited at once (600 -> 499)
    setDraft(n === Number(whole) ? text : null);
  };
  const decimal = draft !== null && /[.,]/.test(draft);

  return (
    <div className={styles.field}>
      <div className={styles.stepper} role="group" aria-label={label}>
        {steps.map((step) => (
          <button
            key={`-${step}`}
            type="button"
            className={styles.step}
            onClick={() => change(-step)}
            disabled={value <= min}
            aria-label={`${label} minus ${step}`}
          >
            −{step}
          </button>
        ))}
        <label className={styles.value}>
          <span className="visually-hidden">{label}</span>
          <input
            inputMode="numeric"
            pattern="[0-9]*"
            value={draft ?? format(value)}
            onChange={onType}
            onBlur={() => setDraft(null)}
            onFocus={(event) => event.target.select()}
            readOnly={format !== String}
            className="tabular"
          />
          {suffix && <small>{suffix}</small>}
        </label>
        {[...steps].reverse().map((step) => (
          <button
            key={`+${step}`}
            type="button"
            className={styles.step}
            onClick={() => change(step)}
            disabled={value >= max}
            aria-label={`${label} plus ${step}`}
          >
            +{step}
          </button>
        ))}
      </div>
      {decimal && (
        <p className={styles.hint} role="status">
          Whole numbers only: {value}
          {suffix && ` ${suffix}`}
        </p>
      )}
    </div>
  );
}
