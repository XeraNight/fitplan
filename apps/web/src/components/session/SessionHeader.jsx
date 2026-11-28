import { useEffect, useState } from "react";
import { formatClock } from "../../utils/format.js";
import Button from "../ui/Button.jsx";
import styles from "./SessionHeader.module.css";

// Routine name, running timer since the start and the Finish button (focus mode: no tab bar).
export default function SessionHeader({ name, startTime, onFinish }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className={styles.header}>
      <div>
        <h1>{name}</h1>
        <span className={`${styles.timer} tabular`}>
          <i aria-hidden="true" />
          {formatClock((now - new Date(startTime)) / 1000)}
        </span>
      </div>
      <Button variant="secondary" small onClick={onFinish}>
        Finish
      </Button>
    </header>
  );
}
