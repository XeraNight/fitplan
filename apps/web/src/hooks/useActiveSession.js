import { useCallback, useRef, useState } from "react";
import * as sessionsApi from "../api/sessionsApi.js";
import { useAsync } from "./useAsync.js";

// The active workout (US2). A logged set appears at once as "saving…" and is replaced by
// the server's answer (with the PR flag) a moment later: logging never waits for the network.
export function useActiveSession() {
  const { data, error, loading, reload } = useAsync(sessionsApi.getActiveSession, []);
  // local changes (new sets, start, finish) on top of the loaded workout; a reload replaces them
  const [edits, setEdits] = useState({ base: undefined, session: undefined });
  const [pending, setPending] = useState([]);
  const nextId = useRef(1);

  const current = (e) => (e.base === data && e.session !== undefined ? e.session : (data ?? null));
  const session = current(edits);
  const update = useCallback(
    (change) => setEdits((e) => ({ base: data, session: change(current(e)) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- current() only reads data
    [data],
  );

  const start = useCallback(
    async (routineId) => {
      const started = await sessionsApi.startSession(routineId);
      update(() => started);
      return started;
    },
    [update],
  );

  const logSet = useCallback(
    async (exerciseId, weightKg, reps) => {
      const tempId = nextId.current++;
      setPending((list) => [...list, { tempId, exerciseId, weightKg, reps }]);
      try {
        const { set } = await sessionsApi.logSet(session._id, { exerciseId, weightKg, reps });
        update((s) => ({ ...s, sets: [...s.sets, set] }));
        return set;
      } finally {
        setPending((list) => list.filter((p) => p.tempId !== tempId));
      }
    },
    [session, update],
  );

  const finish = useCallback(async () => {
    const done = await sessionsApi.finishSession(session._id);
    update(() => null);
    return done;
  }, [session, update]);

  const discard = useCallback(async () => {
    await sessionsApi.discardSession(session._id);
    update(() => null);
  }, [session, update]);

  return { session, pending, loading, error, reload, start, logSet, finish, discard };
}
