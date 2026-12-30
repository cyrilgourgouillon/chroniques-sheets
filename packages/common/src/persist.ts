let isAsked = false;

/**
 * Asks the browser to keep what is stored here: some of them empty a site that nobody has visited for a week, or when
 * the disk is full. Only once there is something to lose, since Firefox asks the player.
 */
export async function protectStorage() {
  if (isAsked || !navigator.storage?.persist) return;
  isAsked = true;
  try {
    if (!(await navigator.storage.persisted())) await navigator.storage.persist();
  } catch {
    // What is kept stays as safe as it was: a copy in a file is there for that.
  }
}
