export type LoadResult<T> = { ok: true; data: T } | { ok: false; error: string };

export function loadOk<T>(data: T): LoadResult<T> {
  return { ok: true, data };
}

export function loadError<T>(error: string): LoadResult<T> {
  return { ok: false, error };
}
