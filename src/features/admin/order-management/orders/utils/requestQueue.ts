/** Bounded work queue, not a result cache. Aborted queued work never starts. */
export function createRequestQueue(concurrency: number) {
  let active = 0;
  const waiting: Array<() => void> = [];
  function drain() {
    while (active < concurrency && waiting.length) waiting.shift()!();
  }
  return function run<T>(
    task: () => Promise<T>,
    signal: AbortSignal,
  ): Promise<T> {
    return new Promise((resolve, reject) => {
      const abort = () => {
        const index = waiting.indexOf(start);
        if (index !== -1) waiting.splice(index, 1);
        reject(new DOMException("Request cancelled", "AbortError"));
      };
      const start = () => {
        signal.removeEventListener("abort", abort);
        if (signal.aborted) {
          abort();
          return;
        }
        active++;
        Promise.resolve()
          .then(task)
          .then(resolve, reject)
          .finally(() => {
            active--;
            drain();
          });
      };
      if (signal.aborted) {
        abort();
        return;
      }
      signal.addEventListener("abort", abort, { once: true });
      waiting.push(start);
      drain();
    });
  };
}

export const runOrderRequest = createRequestQueue(4);
