import { useCallback, useRef } from "react";
import { useBeforeUnload, useBlocker } from "react-router-dom";

// Guards a page with unsaved changes (Technical Design §4.2). Inside the app the page asks itself:
// blocker.state is "blocked", proceed() leaves and reset() stays. On a reload or a closed tab only
// the browser can ask. After allowLeaving() (a successful save) nothing is asked.
export function useUnsavedChanges(changed) {
  const allowed = useRef(false);
  const unsaved = useCallback(() => changed && !allowed.current, [changed]);
  const allowLeaving = useCallback(() => {
    allowed.current = true;
  }, []);

  useBeforeUnload(useCallback((event) => unsaved() && event.preventDefault(), [unsaved]));
  return { blocker: useBlocker(unsaved), allowLeaving };
}
