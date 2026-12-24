import { useState } from "react";
import { formatDate, formatDay, formatKg, formatNumber } from "../../utils/format.js";
import PRBadge from "../session/PRBadge.jsx";
import styles from "./ProgressChart.module.css";

// Hand-written SVG line chart (Technical Design §4.6): one point per finished workout.
// The drawing has its own units (viewBox), the browser scales it to the width of the screen.
const WIDTH = 340;
const HEIGHT = 190;
const LEFT = 52; // room for the values on the left
const RIGHT = 12;
const TOP = 12;
const BOTTOM = 26; // room for the dates

// What the chart can show; the names are the fields of a point (Technical Design §9.4).
export const METRICS = [
  ["topWeightKg", "Top weight"],
  ["tonnageKg", "Volume"],
];

export default function ProgressChart({ points, metric }) {
  const [picked, setPicked] = useState(null);

  if (points.length < 2) {
    return (
      <>
        {points.length === 1 && <Detail point={points[0]} metric={metric} />}
        <p className={styles.few}>
          The chart appears after two finished workouts with this exercise.
        </p>
      </>
    );
  }

  const last = points.length - 1;
  const selected = picked ?? last;
  const values = points.map((point) => point[metric]);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const padding = (max - min) * 0.1 || 1; // 10 % above and below; 1 when all values are equal
  const low = min - padding;
  const high = max + padding;

  // workout number -> x, value -> y (in SVG the y axis grows downwards)
  const step = (WIDTH - LEFT - RIGHT) / last;
  const x = (i) => LEFT + i * step;
  const y = (value) => TOP + ((high - value) / (high - low)) * (HEIGHT - TOP - BOTTOM);

  const gridValues = [...new Set([min, Math.round((min + max) / 2), max])];
  const dateIndexes = [...new Set([0, Math.floor(last / 2), last])];

  // a tap, a finger or the mouse chooses the nearest workout
  const pick = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    const position = ((event.clientX - box.left) / box.width) * WIDTH;
    setPicked(Math.min(last, Math.max(0, Math.round((position - LEFT) / step))));
  };

  return (
    <>
      <Detail point={points[selected]} metric={metric} />
      <svg
        className={styles.chart}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={`${new Map(METRICS).get(metric)} in the last ${points.length} workouts`}
        onPointerDown={pick}
        onPointerMove={pick}
      >
        {gridValues.map((value) => (
          <g key={value}>
            <line
              className={styles.grid}
              x1={LEFT}
              x2={WIDTH - RIGHT}
              y1={y(value)}
              y2={y(value)}
            />
            <text className={styles.label} x={LEFT - 10} y={y(value) + 4} textAnchor="end">
              {formatNumber(value)}
            </text>
          </g>
        ))}
        {dateIndexes.map((i) => (
          <text
            key={i}
            className={styles.label}
            x={i === last ? WIDTH : x(i)}
            y={HEIGHT - 6}
            textAnchor={i === last ? "end" : "middle"}
          >
            {formatDay(points[i].date)}
          </text>
        ))}
        <line
          className={styles.cursor}
          x1={x(selected)}
          x2={x(selected)}
          y1={TOP}
          y2={HEIGHT - BOTTOM}
        />
        <polyline
          className={styles.line}
          points={values.map((v, i) => `${x(i)},${y(v)}`).join(" ")}
        />
        {points.map((point, i) => {
          // a record is about the weight (R-4), so the volume has no gold points
          const gold = metric === "topWeightKg" && point.isPR;
          return (
            <circle
              key={point.sessionId}
              className={`${gold ? styles.pr : styles.point} ${i === selected ? styles.selected : ""}`}
              cx={x(i)}
              cy={y(values[i])}
              r={gold ? 6 : 4}
            />
          );
        })}
      </svg>
      <DataTable points={points} />
    </>
  );
}

// The numbers of the chosen workout, written above the chart.
function Detail({ point, metric }) {
  const weight = (
    <>
      {formatKg(point.topWeightKg)} {point.isPR && <PRBadge />}
    </>
  );
  const volume = formatKg(point.tonnageKg);
  const byWeight = metric === "topWeightKg";
  return (
    <p className={styles.detail}>
      <b className="tabular">{byWeight ? weight : volume}</b>
      <span>
        {formatDate(point.date)} · {byWeight ? <>volume {volume}</> : <>top weight {weight}</>}
      </span>
    </p>
  );
}

// The same numbers for screen readers: a picture cannot be read aloud.
function DataTable({ points }) {
  return (
    <table className="visually-hidden">
      <caption>Last {points.length} workouts</caption>
      <thead>
        <tr>
          <th>Date</th>
          <th>Top weight</th>
          <th>Volume</th>
          <th>Personal record</th>
        </tr>
      </thead>
      <tbody>
        {points.map((point) => (
          <tr key={point.sessionId}>
            <td>{formatDate(point.date)}</td>
            <td>{formatKg(point.topWeightKg)}</td>
            <td>{formatKg(point.tonnageKg)}</td>
            <td>{point.isPR ? "yes" : "no"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
