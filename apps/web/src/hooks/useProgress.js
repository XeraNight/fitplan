import { useState } from "react";
import * as progressApi from "../api/progressApi.js";
import { useAsync } from "./useAsync.js";

// US3: one record per trained exercise + the chart points of the chosen exercise.
// Until the user chooses, it is the exercise with the newest record.
export function useProgress() {
  const [chosenId, choose] = useState(null);
  const records = useAsync(progressApi.listPRs, []);
  const exerciseId = chosenId ?? newest(records.data ?? [])?.exerciseId;
  const series = useAsync(
    () => (exerciseId ? progressApi.getExerciseProgress(exerciseId) : Promise.resolve(null)),
    [exerciseId],
  );

  return {
    records: records.data,
    exerciseId,
    choose,
    // while another exercise loads, the points of the previous one are not shown
    points: series.loading ? undefined : series.data?.points,
    error: records.error ?? series.error,
    reload: () => {
      records.reload();
      series.reload();
    },
  };
}

const newest = (records) =>
  [...records].sort((a, b) => b.maxWeightAt.localeCompare(a.maxWeightAt))[0];
