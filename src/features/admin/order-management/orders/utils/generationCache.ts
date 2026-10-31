/**
 * Per-row read results that live as long as one server result. The virtual
 * table unmounts rows that scroll out of view, so values kept in component
 * state were lost and re-fetched on scrolling back. A new `generation` (the
 * server's order list identity, which changes on router.refresh() - e.g.
 * after adding a note) drops everything, so a refresh still reads fresh data.
 * An undefined generation is never cached.
 */
export function createGenerationCache<T>() {
  let generation: unknown;
  const values = new Map<string, T>();
  return {
    get(currentGeneration: unknown, key: string): T | undefined {
      if (currentGeneration === undefined || currentGeneration !== generation)
        return undefined;
      return values.get(key);
    },
    set(currentGeneration: unknown, key: string, value: T) {
      if (currentGeneration === undefined) return;
      if (currentGeneration !== generation) {
        generation = currentGeneration;
        values.clear();
      }
      values.set(key, value);
    },
  };
}
