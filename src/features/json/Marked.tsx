import { normalized } from '@/shared/utils/normalized';

/** A text with what is looked for brought out. */
export default function Marked({ text, query }: { text: string; query: string }) {
  const needle = normalized(query).trim();
  const plain = normalized(text);
  // A letter written with a separate accent would shift the rest.
  const start = needle && plain.length === text.length ? plain.indexOf(needle) : -1;
  if (start < 0) return text;
  return (
    <>
      {text.slice(0, start)}
      <mark>{text.slice(start, start + needle.length)}</mark>
      {text.slice(start + needle.length)}
    </>
  );
}
