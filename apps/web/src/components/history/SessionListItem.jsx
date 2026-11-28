import { Link } from "react-router-dom";
import { formatDate, formatDuration, formatKg } from "../../utils/format.js";
import Badge from "../ui/Badge.jsx";
import styles from "./SessionListItem.module.css";

// One finished workout in the history: routine, date, duration, volume, records.
export default function SessionListItem({ item }) {
  return (
    <Link to={`/history/${item.id}`} className={styles.row}>
      <div className={styles.main}>
        <b>{item.routineName}</b>
        <span className={styles.meta}>
          {formatDate(item.startTime)} · {formatDuration(item.durationSec)}
        </span>
      </div>
      <div className={styles.side}>
        <b className="tabular">{formatKg(item.totalVolumeKg)}</b>
        {item.prCount > 0 ? (
          <Badge tone="gold">{item.prCount} PR</Badge>
        ) : (
          <span className={styles.meta}>no PR</span>
        )}
      </div>
    </Link>
  );
}
