/** Hands a file to whoever is at the screen. */
export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(link);
  link.click();
  link.remove();
  // Some browsers read it after the click.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return name;
}

/** A name that every system accepts. */
export const fileNameOf = (text: string, otherwise: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '')
  .toLowerCase() || otherwise;

/** The day, as files are named by it: they stay in order. */
export const fileDate = (date: Date) => date.toLocaleDateString('sv');
