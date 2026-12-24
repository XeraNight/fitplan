import styles from "./Chips.module.css";

// A row of small buttons, exactly one is on. options = [[value, text], …]
export default function Chips({ label, options, value, onChange }) {
  return (
    <div className={styles.chips} role="group" aria-label={label}>
      {options.map(([option, text]) => (
        <button
          key={option}
          type="button"
          className={`${styles.chip} ${option === value ? styles.on : ""}`}
          aria-pressed={option === value}
          onClick={() => onChange(option)}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
