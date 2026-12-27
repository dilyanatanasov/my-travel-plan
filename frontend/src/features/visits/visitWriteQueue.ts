/**
 * Country edits reach the server one at a time, in the order they were made.
 *
 * The map shows each edit at once, so a second tap can land before the first
 * has been answered. Sent in parallel they could arrive in either order and
 * the last answer would win, not the last tap.
 */
let pending = 0;
let tail: Promise<unknown> = Promise.resolve();

export function enqueueVisitWrite<T>(run: () => Promise<T>): Promise<T> {
  pending += 1;
  const result = tail.then(run).finally(() => {
    pending -= 1;
  });
  tail = result.catch(() => undefined);
  return result;
}

/**
 * True while an edit is waiting behind the one being answered now. Re-reading
 * the list then would briefly paint the map without the newer edit.
 */
export function hasLaterVisitWrites(): boolean {
  return pending > 1;
}
