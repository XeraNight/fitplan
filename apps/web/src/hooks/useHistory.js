import { useCallback, useEffect, useState } from "react";
import * as sessionsApi from "../api/sessionsApi.js";

// Finished workouts (US4), 20 per page; loadMore() appends the next page.
export function useHistory() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async (pageToLoad) => {
    setLoading(true);
    setError(null);
    try {
      const result = await sessionsApi.listHistory(pageToLoad);
      setItems((list) => (pageToLoad === 1 ? result.items : [...list, ...result.items]));
      setTotal(result.total);
      setPage(pageToLoad);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(1);
  }, [load]);

  return {
    items,
    total,
    loading,
    error,
    hasMore: items.length < total,
    loadMore: () => load(page + 1),
    reload: () => load(1),
  };
}
