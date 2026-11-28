import { formatDate } from "../../utils/format.js";
import Button from "../ui/Button.jsx";
import styles from "./UnfinishedSessionBanner.module.css";

// R-3 in the app: only one workout can be active, so an unfinished one is offered first.
export default function UnfinishedSessionBanner({ session, onContinue, onFinish, onDiscard }) {
  return (
    <section className={styles.banner} aria-label="Unfinished workout">
      <p>
        Unfinished workout from <b>{formatDate(session.startTime)}</b>: {session.routineName}
      </p>
      <div className={styles.actions}>
        <Button small onClick={onContinue}>
          Continue
        </Button>
        <Button variant="secondary" small onClick={onFinish}>
          Finish
        </Button>
        <Button variant="danger-text" small onClick={onDiscard}>
          Discard
        </Button>
      </div>
    </section>
  );
}
