let isAsked = false;

/**
 * Asks the browser to keep what is stored here: some of them empty a site that nobody has visited for a week, or when
 * the disk is full. Only once the player has something to lose, since Firefox asks them.
 */
export async function protectStorage() {
  if (isAsked || !navigator.storage?.persist) return;
  isAsked = true;
  try {
    if (!(await navigator.storage.persisted())) await navigator.storage.persist();
  } catch {
    // The sheets stay as safe as they were: the reminder of the copies is there for that.
  }
}
