const pending = new Map<string, Promise<unknown>>();

/** 같은 키의 비동기 작업은 한 번만 실행합니다. StrictMode가 effect를 두 번 돌려도 1회용 코드를 다시 보내지 않습니다. */
export function oncePerKey<T>(key: string, run: () => Promise<T>): Promise<T> {
  const existing = pending.get(key) as Promise<T> | undefined;
  if (existing) return existing;
  const promise = run();
  pending.set(key, promise);
  return promise;
}
