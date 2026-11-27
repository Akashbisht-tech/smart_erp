import { useCallback, useEffect, useState } from "react";
import { request } from "./client";

function fetchSpec(spec) {
  if (typeof spec === "string" || Array.isArray(spec)) {
    const [path, opts] = typeof spec === "string" ? [spec] : spec;
    return request(path, opts);
  }
  const entries = Object.entries(spec);
  return Promise.all(
    entries.map(([, s]) => {
      const [path, opts] = typeof s === "string" ? [s] : s;
      return request(path, opts);
    })
  ).then((results) => Object.fromEntries(entries.map(([k], i) => [k, results[i]])));
}

const noop = () => {};

/**
 * Fetch one endpoint (or several in parallel). Pass null to skip.
 *   const { data, loading, error, reload } = useApi("/student/dashboard");
 *   const { data } = useApi({ a: "/x", b: ["/y", { emptyOn404: true }] });
 */
export function useApi(spec) {
  const key = spec == null ? null : JSON.stringify(spec);
  const [nonce, setNonce] = useState(0);
  const reqKey = key == null ? null : `${key}#${nonce}`;
  const [state, setState] = useState({ reqKey: undefined, data: null, error: null });

  useEffect(() => {
    if (reqKey == null) return;
    let alive = true;
    fetchSpec(JSON.parse(key)).then(
      (data) => alive && setState({ reqKey, data, error: null }),
      (error) => alive && setState({ reqKey, data: null, error })
    );
    return () => {
      alive = false;
    };
  }, [reqKey, key]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  if (reqKey == null) return { data: null, loading: false, error: null, reload: noop };
  const loading = state.reqKey !== reqKey;
  return { data: state.data, loading, error: loading ? null : state.error, reload };
}
