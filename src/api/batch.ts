type Waiting<T> = {
  promise: Promise<T | null>;
  resolve: (found: T | null) => void;
  reject: (error: unknown) => void;
};

/**
 * Many parts of a page each ask for one thing. This asks the API once for all of them.
 * What the API leaves out, because it is hidden or gone, is null.
 */
export function batched<T>(
  most: number,
  ask: (keys: string[]) => Promise<Map<string, T>>,
): (key: string) => Promise<T | null> {
  let waiting = new Map<string, Waiting<T>>();

  async function send(): Promise<void> {
    const all = [...waiting];
    waiting = new Map();
    for (let from = 0; from < all.length; from += most) {
      const part = all.slice(from, from + most);
      ask(part.map(([key]) => key)).then(
        (found) => {
          for (const [key, one] of part) one.resolve(found.get(key) ?? null);
        },
        (error) => {
          for (const [, one] of part) one.reject(error);
        },
      );
    }
  }

  return (key) => {
    const already = waiting.get(key);
    if (already) return already.promise;
    if (waiting.size === 0) setTimeout(send, 5);
    const one = Promise.withResolvers<T | null>();
    waiting.set(key, one);
    return one.promise;
  };
}
