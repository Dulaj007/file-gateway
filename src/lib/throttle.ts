// Spaces chunks out so that their average stays at the target rate. Every chunk
// is given its place in time, right behind the one before it. A pause in the
// transfer is not caught up on afterwards, and several streams can share one
// throttle: they are then served in turn and stay within the rate together.
export function createThrottle(bytesPerSecond: number) {
  let nextFree = 0;

  return async function wait(chunkLength: number): Promise<void> {
    if (bytesPerSecond <= 0) return; // unlimited
    const now = Date.now();
    nextFree = Math.max(now, nextFree) + (chunkLength / bytesPerSecond) * 1000;
    await new Promise<void>((resolve) => setTimeout(resolve, nextFree - now));
  };
}

export type Throttle = ReturnType<typeof createThrottle>;
