import { useCallback, useEffect, useState } from "react";
import type { RajasthanDataset } from "./types";

type State = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; data: RajasthanDataset };

export function useRajasthanData() {
  const [state, setState] = useState<State>({ status: "loading" });

  const load = useCallback(async () => {
    setState({ status: "loading" });
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}data/rajasthan.json`, { cache: "no-cache" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as RajasthanDataset;
      if (!Array.isArray(data.records) || !data.meta) throw new Error("Unexpected file shape");
      setState({ status: "ready", data });
    } catch (e) {
      setState({ status: "error", message: e instanceof Error ? e.message : String(e) });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { state, reload: load };
}
